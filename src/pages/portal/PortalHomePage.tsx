import { useEffect, useMemo, useState } from "react";
import { es } from "../../api/edgesparkClient";
import { Button } from "../../components/ui/Button";

type Dossier = {
  id: number;
  address: string;
  status: string;
  createdAt: number;
};

function simplifiedStatus(status: string) {
  switch (status) {
    case "Nieuwe aanvraag":
      return "Aanvraag ontvangen";
    case "In behandeling":
      return "In behandeling";
    case "Inspectie gepland":
      return "Inspectie gepland";
    case "Inspectie uitgevoerd":
      return "Inspectie uitgevoerd";
    case "Rapportage afgerond":
      return "Rapportage gereed";
    case "Energielabel gecertificeerd":
      return "Energielabel gecertificeerd";
    default:
      return status;
  }
}

export function PortalHomePage() {
  const [data, setData] = useState<Dossier[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const res = await es.api.fetch("/api/dossiers/my");
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
      }
      setLoading(false);
    })();
  }, []);

  const sorted = useMemo(() => {
    return [...data].sort((a, b) => b.createdAt - a.createdAt);
  }, [data]);

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-black">Klantportaal</h1>
          <p className="mt-1 text-sm text-black/70">Volg je dossier en download documenten zodra ze klaar staan.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => (window.location.href = "/aanvraag")}>Nieuwe aanvraag</Button>
          <Button
            className="bg-white text-black border border-black/15 hover:bg-black/5"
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

      <div className="mt-8 grid gap-3">
        {loading ? (
          <div className="rounded-2xl border border-black/10 bg-white p-6 text-sm text-black/70">Laden…</div>
        ) : sorted.length === 0 ? (
          <div className="rounded-2xl border border-black/10 bg-white p-6 text-sm text-black/70">
            Nog geen dossiers.
          </div>
        ) : (
          sorted.map((d) => (
            <a
              key={d.id}
              href={`/portal/dossiers/${d.id}`}
              className="rounded-2xl border border-black/10 bg-white p-5 transition hover:border-black/20"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-medium text-black">Dossier #{d.id}</div>
                <div className="text-sm text-black/70">{simplifiedStatus(d.status)}</div>
              </div>
              <div className="mt-2 text-sm text-black/70">{d.address}</div>
            </a>
          ))
        )}
      </div>
    </div>
  );
}
