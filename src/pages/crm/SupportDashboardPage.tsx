import { useEffect, useState, useMemo } from "react";
import { es } from "../../api/edgesparkClient";
import { useAuthStore } from "../../store/authStore";
import { Button } from "../../components/ui/Button";
import { KanbanBoard, type KanbanColumn, type DossierCard } from "../../components/KanbanBoard";
import { Calendar, Plus } from "lucide-react";

type Dossier = {
  id: number;
  address: string;
  applicantName: string;
  status: string;
  createdAt: number;
};

export function SupportDashboardPage() {
  const { profile } = useAuthStore();
  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await es.api.fetch("/api/crm/dossiers");
        if (res.ok) {
          const json = await res.json();
          setDossiers(json.data);
        }
      } catch (err) {
        console.error("Failed to fetch dossiers:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const kanbanColumns: KanbanColumn[] = useMemo(() => {
    const statusOrder = [
      "Nieuwe aanvraag",
      "In behandeling",
      "Inspectie gepland",
      "Inspectie uitgevoerd",
      "Rapportage afgerond",
      "Energielabel gecertificeerd",
    ];

    const columnConfig = {
      "Nieuwe aanvraag": { title: "Nieuwe Aanvragen", color: "blue", description: "Net ingediend" },
      "In behandeling": { title: "In Behandeling", color: "amber", description: "Wordt voorbereidt" },
      "Inspectie gepland": { title: "Inspectie Gepland", color: "orange", description: "Wacht op inspectie" },
      "Inspectie uitgevoerd": { title: "Inspectie Uitgevoerd", color: "purple", description: "Wacht op rapport" },
      "Rapportage afgerond": { title: "Rapport Gereed", color: "slate", description: "Wacht op certificering" },
      "Energielabel gecertificeerd": { title: "Afgerond", color: "emerald", description: "Klaar voor levering" },
    };

    const grouped = dossiers.reduce(
      (acc, d) => {
        const col = acc[d.status] || [];
        acc[d.status] = [...col, d];
        return acc;
      },
      {} as Record<string, Dossier[]>
    );

    return statusOrder.map((status) => {
      const cards = (grouped[status] || []).map((d) => ({
        id: d.id,
        title: `Dossier #${d.id}`,
        subtitle: `${d.applicantName} • ${d.address}`,
        status: d.status,
        href: `/crm/dossiers/${d.id}`,
      }));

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
  }, [dossiers]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Dossier Management</h1>
            <p className="mt-1 text-sm text-slate-600">
              {profile?.role === "support" ? "Beheer dossiers en plan inspecties" : "Volg alle dossiers"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {profile?.role === "support" && (
              <a
                href="/calendar"
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 inline-flex items-center gap-2"
              >
                <Calendar className="w-4 h-4" />
                Kalender
              </a>
            )}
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
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-full px-6 py-8">
        {loading ? (
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-200 animate-pulse mb-4" />
              <p className="text-slate-600">Dossiers laden…</p>
            </div>
          </div>
        ) : (
          <>
            {/* Stats Bar */}
            <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {kanbanColumns.map((col) => (
                <div key={col.id} className="rounded-lg border border-slate-200 bg-white p-3 text-center">
                  <p className="text-xs text-slate-600">{col.title}</p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">{col.count}</p>
                </div>
              ))}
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
