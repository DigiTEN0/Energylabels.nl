import { useEffect, useState, useMemo } from "react";
import { es } from "../../api/edgesparkClient";
import { Button } from "../../components/ui/Button";
import { KanbanBoard, type KanbanColumn, type DossierCard } from "../../components/KanbanBoard";
import { Calendar, Clock, CheckCircle } from "lucide-react";

type Dossier = {
  id: number;
  address: string;
  applicantName: string;
  status: string;
  createdAt: number;
};

type Inspection = {
  id: number;
  dossierId: number;
  scheduledAt: number | null;
};

export function InspectorDashboardPage() {
  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const dRes = await es.api.fetch("/api/crm/dossiers");
        const iRes = await es.api.fetch("/api/inspections/my");
        
        if (dRes.ok) {
          const json = await dRes.json();
          setDossiers(json.data);
        }
        
        if (iRes.ok) {
          const json = await iRes.json();
          setInspections(json.data);
        }
      } catch (err) {
        console.error("Failed to fetch data:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const dossiersMap = useMemo(() => {
    return dossiers.reduce((acc, d) => {
      acc[d.id] = d;
      return acc;
    }, {} as Record<number, Dossier>);
  }, [dossiers]);

  const kanbanColumns: KanbanColumn[] = useMemo(() => {
    // Categorize dossiers by status for inspector view
    const statusOrder = [
      "Inspectie gepland",
      "Inspectie uitgevoerd",
      "Rapportage afgerond",
      "Energielabel gecertificeerd",
    ];

    const columnConfig = {
      "Inspectie gepland": { title: "Geplande Inspecties", color: "blue", description: "Aankomende taken" },
      "Inspectie uitgevoerd": { title: "Afgerond", color: "emerald", description: "Klaar voor rapport" },
      "Rapportage afgerond": { title: "Rapport Gereed", color: "slate", description: "Wacht op certificering" },
      "Energielabel gecertificeerd": { title: "Ingeleverd", color: "emerald", description: "Voltooide projecten" },
    };

    const grouped = dossiers
      .filter((d) => statusOrder.includes(d.status))
      .reduce(
        (acc, d) => {
          const col = acc[d.status] || [];
          acc[d.status] = [...col, d];
          return acc;
        },
        {} as Record<string, Dossier[]>
      );

    return statusOrder.map((status) => {
      const cards = (grouped[status] || []).map((d) => {
        const inspection = inspections.find((i) => i.dossierId === d.id);
        const scheduledDate = inspection?.scheduledAt
          ? new Date(inspection.scheduledAt * 1000).toLocaleDateString("nl-NL")
          : null;

        return {
          id: d.id,
          title: `Dossier #${d.id}`,
          subtitle: `${d.applicantName} • ${d.address}`,
          status: d.status,
          href: `/crm/dossiers/${d.id}`,
          badge: scheduledDate ? `Geplanned: ${scheduledDate}` : undefined,
        };
      });

      const config = columnConfig[status] || { title: status, color: "slate" };
      return {
        id: status,
        title: config.title,
        description: config.description,
        count: cards.length,
        cards,
        color: config.color,
      };
    });
  }, [dossiers, inspections]);

  // Upcoming inspections
  const upcomingInspections = useMemo(() => {
    return inspections
      .filter((i) => i.scheduledAt && i.scheduledAt > Math.floor(Date.now() / 1000))
      .sort((a, b) => (a.scheduledAt || 0) - (b.scheduledAt || 0))
      .slice(0, 5)
      .map((i) => {
        const d = dossiersMap[i.dossierId];
        return {
          ...i,
          dossier: d,
        };
      });
  }, [inspections, dossiersMap]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Mijn Inspecties</h1>
            <p className="mt-1 text-sm text-slate-600">Volg je geplande inspecties en toegewezen dossiers</p>
          </div>
          <Button
            className="bg-white text-slate-900 border border-slate-200 hover:bg-slate-50"
            onClick={async () => {
              await es.auth.signOut();
              window.location.href = "/";
            }}
          >
            Uitloggen
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-full px-6 py-8">
        {loading ? (
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-200 animate-pulse mb-4" />
              <p className="text-slate-600">Gegevens laden…</p>
            </div>
          </div>
        ) : (
          <>
            {/* Upcoming Inspections Card */}
            {upcomingInspections.length > 0 && (
              <div className="mb-8 rounded-xl border border-blue-200 bg-blue-50 p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Calendar className="w-5 h-5 text-blue-600" />
                  <h2 className="text-lg font-bold text-blue-900">Aankomende Inspecties</h2>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {upcomingInspections.map((insp) => (
                    <a
                      key={insp.id}
                      href={`/crm/dossiers/${insp.dossierId}`}
                      className="rounded-lg border border-blue-200 bg-white p-4 transition hover:border-blue-300 hover:shadow-md"
                    >
                      <div className="text-xs font-medium text-blue-600 mb-2">
                        {new Date(insp.scheduledAt! * 1000).toLocaleDateString("nl-NL", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                        })}
                      </div>
                      <p className="font-semibold text-slate-900">Dossier #{insp.dossierId}</p>
                      <p className="mt-1 text-sm text-slate-600 line-clamp-2">
                        {insp.dossier?.applicantName}
                      </p>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Stats Bar */}
            <div className="mb-8 grid grid-cols-3 gap-4">
              {[
                {
                  label: "Geplande inspecties",
                  count: kanbanColumns[0]?.count || 0,
                  icon: Clock,
                },
                {
                  label: "In uitvoering",
                  count: kanbanColumns[1]?.count || 0,
                  icon: CheckCircle,
                },
                {
                  label: "Totaal dossiers",
                  count: dossiers.length,
                  icon: Calendar,
                },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="rounded-lg border border-slate-200 bg-white p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-slate-600">{stat.label}</p>
                        <p className="mt-2 text-3xl font-bold text-slate-900">{stat.count}</p>
                      </div>
                      <Icon className="w-6 h-6 text-slate-400" />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Kanban Board */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <KanbanBoard columns={kanbanColumns} />
            </div>
          </>
        )}
      </main>
    </div>
  );
}
