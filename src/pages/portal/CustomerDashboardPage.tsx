import { useEffect, useState, useMemo } from "react";
import { es } from "../../api/edgesparkClient";
import { useAuthStore } from "../../store/authStore";
import { Button } from "../../components/ui/Button";
import { KanbanBoard, type KanbanColumn } from "../../components/KanbanBoard";
import { NewRequestModal } from "../../components/NewRequestModal";
import { Plus, FileText, CheckCircle } from "lucide-react";

type Dossier = {
  id: number;
  address: string;
  status: string;
  createdAt: number;
};

function simplifyStatus(status: string): string {
  const map: Record<string, string> = {
    "Nieuwe aanvraag": "Ontvangen",
    "In behandeling": "In behandeling",
    "Inspectie gepland": "Inspectie gepland",
    "Inspectie uitgevoerd": "Inspectie afgerond",
    "Rapportage afgerond": "Rapport gereed",
    "Energielabel gecertificeerd": "Gecertificeerd",
  };
  return map[status] || status;
}

export function CustomerDashboardPage() {
  const { user } = useAuthStore();
  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewRequestModal, setShowNewRequestModal] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await es.api.fetch("/api/dossiers/my");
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
      "Nieuwe aanvraag": { title: "Ingediend", color: "blue", description: "Uw aanvraag is ontvangen" },
      "In behandeling": { title: "In Behandeling", color: "amber", description: "We bereiden alles voor" },
      "Inspectie gepland": { title: "Inspectie Gepland", color: "orange", description: "Datum staat vast" },
      "Inspectie uitgevoerd": { title: "Afgerond", color: "purple", description: "Inspectie is klaar" },
      "Rapportage afgerond": { title: "Rapport Gereed", color: "slate", description: "Rapport is gemaakt" },
      "Energielabel gecertificeerd": { title: "Gecertificeerd", color: "emerald", description: "Energielabel geldig" },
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
        subtitle: d.address,
        status: d.status,
        href: `/portal/dossiers/${d.id}`,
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

  const completedCount = useMemo(() => {
    return dossiers.filter((d) => d.status === "Energielabel gecertificeerd").length;
  }, [dossiers]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Mijn Dossiers</h1>
            <p className="mt-1 text-sm text-slate-600">Volg het proces van uw aanvraag tot certificering</p>
          </div>
          <div className="flex items-center gap-3">
            <Button onClick={() => setShowNewRequestModal(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Nieuwe Aanvraag
            </Button>
            <Button
              className="bg-white text-slate-900 border border-slate-200 hover:bg-slate-50"
              onClick={async () => {
                await es.auth.signOut();
                localStorage.removeItem("energylabel-auth");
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
            {/* Summary Stats */}
            <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-600">Totaal dossiers</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900">{dossiers.length}</p>
                  </div>
                  <FileText className="w-6 h-6 text-slate-400" />
                </div>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-emerald-600">Gecertificeerd</p>
                    <p className="mt-2 text-3xl font-bold text-emerald-900">{completedCount}</p>
                  </div>
                  <CheckCircle className="w-6 h-6 text-emerald-600" />
                </div>
              </div>
              <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-blue-600">In behandeling</p>
                    <p className="mt-2 text-3xl font-bold text-blue-900">
                      {dossiers.filter((d) => 
                        !["Nieuwe aanvraag", "Energielabel gecertificeerd"].includes(d.status)
                      ).length}
                    </p>
                  </div>
                  <Plus className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </div>

            {/* Empty State */}
            {dossiers.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
                <FileText className="mx-auto w-12 h-12 text-slate-400 mb-4" />
                <h3 className="text-lg font-semibold text-slate-900">Geen dossiers</h3>
                <p className="mt-2 text-sm text-slate-600">
                  Start met het indienen van uw eerste aanvraag voor een energielabel
                </p>
                <Button className="mt-6" onClick={() => (window.location.href = "/aanvraag")}>
                  Aanvraag indienen
                </Button>
              </div>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <KanbanBoard columns={kanbanColumns} />
              </div>
            )}
          </>
        )}
      </main>

      {/* New Request Modal */}
      {user && (
        <NewRequestModal
          open={showNewRequestModal}
          onClose={() => setShowNewRequestModal(false)}
          email={user.email || ""}
          name={user.name || ""}
        />
      )}
    </div>
  );
}
