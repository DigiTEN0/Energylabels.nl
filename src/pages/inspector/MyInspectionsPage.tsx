import { useEffect, useState } from "react";
import { es } from "../../api/edgesparkClient";

type Inspection = {
  id: number;
  dossierId: number;
  scheduledAt: number | null;
  address: string;
};

function formatDateTime(tsSec?: number | null) {
  if (!tsSec) return "—";
  return new Date(tsSec * 1000).toLocaleString();
}

export function MyInspectionsPage() {
  const [items, setItems] = useState<Inspection[]>([]);

  useEffect(() => {
    (async () => {
      const res = await es.api.fetch("/api/inspections/my");
      if (res.ok) setItems((await res.json()).data);
    })();
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-2xl font-semibold text-black">Mijn inspecties</h1>
      <p className="mt-1 text-sm text-black/70">Hier zie je alleen inspecties die aan jou zijn toegewezen.</p>

      <div className="mt-6 grid gap-3">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-black/10 bg-white p-6 text-sm text-black/70">
            Geen inspecties gepland.
          </div>
        ) : (
          items.map((i) => (
            <a
              key={i.id}
              href={`/crm/dossiers/${i.dossierId}`}
              className="rounded-2xl border border-black/10 bg-white p-5 transition hover:border-black/20"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-medium text-black">Dossier #{i.dossierId}</div>
                <div className="text-sm text-black/70">{formatDateTime(i.scheduledAt)}</div>
              </div>
              <div className="mt-2 text-sm text-black/70">{i.address}</div>
            </a>
          ))
        )}
      </div>
    </div>
  );
}
