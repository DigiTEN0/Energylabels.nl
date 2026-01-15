import { useEffect, useMemo, useState } from "react";
import { es } from "../../api/edgesparkClient";
import { useAuthStore } from "../../store/authStore";
import { Button } from "../../components/ui/Button";

type Dossier = {
  id: number;
  address: string;
  applicantName: string;
  status: string;
  createdAt: number;
};

type Stats = {
  totals: {
    totalRequests: number;
    plannedInspections: number;
    performedInspections: number;
    completedDossiers: number;
  };
};

export function CrmHomePage() {
  const { profile } = useAuthStore();
  const [stats, setStats] = useState<Stats | null>(null);
  const [dossiers, setDossiers] = useState<Dossier[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const res = await es.api.fetch("/api/crm/dossiers");
      if (res.ok) {
        const json = await res.json();
        setDossiers(json.data);
      }
      if (profile?.role === "admin") {
        const s = await es.api.fetch("/api/admin/stats");
        if (s.ok) setStats(await s.json());
      }
      setLoading(false);
    })();
  }, [profile?.role]);

  const sorted = useMemo(() => [...dossiers].sort((a, b) => b.createdAt - a.createdAt), [dossiers]);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-black">Intern CRM</h1>
          <p className="mt-1 text-sm text-black/70">
            {profile?.role === "inspector"
              ? "Jouw toegewezen dossiers"
              : "Beheer dossiers, plan inspecties, upload documenten en certificeer"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {profile?.role === "admin" ? (
            <a className="text-sm underline" href="/crm/employees">
              Medewerkers
            </a>
          ) : null}
          {profile?.role === "inspector" ? (
            <a className="text-sm underline" href="/inspecties">
              Mijn inspecties
            </a>
          ) : null}
          <Button
            onClick={async () => {
              await es.auth.signOut();
              window.location.href = "/";
            }}
          >
            Uitloggen
          </Button>
        </div>
      </div>

      {profile?.role === "admin" && stats ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Totaal aanvragen", stats.totals.totalRequests],
            ["Geplande inspecties", stats.totals.plannedInspections],
            ["Uitgevoerde inspecties", stats.totals.performedInspections],
            ["Afgeronde dossiers", stats.totals.completedDossiers],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl border border-black/10 bg-white p-4">
              <div className="text-sm text-black/70">{label}</div>
              <div className="mt-2 text-2xl font-semibold text-black">{value}</div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="mt-8">
        <div className="text-sm font-medium text-black">Dossiers</div>
        <div className="mt-3 grid gap-3">
          {loading ? (
            <div className="rounded-2xl border border-black/10 bg-white p-6 text-sm text-black/70">Laden…</div>
          ) : sorted.length === 0 ? (
            <div className="rounded-2xl border border-black/10 bg-white p-6 text-sm text-black/70">
              Geen dossiers.
            </div>
          ) : (
            sorted.map((d) => (
              <a
                key={d.id}
                href={`/crm/dossiers/${d.id}`}
                className="rounded-2xl border border-black/10 bg-white p-5 transition hover:border-black/20"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-medium text-black">Dossier #{d.id}</div>
                  <div className="text-sm text-black/70">{d.status}</div>
                </div>
                <div className="mt-2 text-sm text-black/70">
                  {d.applicantName} • {d.address}
                </div>
              </a>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
