import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { es } from "../../api/edgesparkClient";

type DossierDetail = {
  dossier: any;
  inspection: any | null;
  certification: any | null;
};

type Doc = {
  id: number;
  title: string;
  docType: string;
  createdAt: number;
  downloadUrl: string;
};

function formatDateTime(tsSec?: number | null) {
  if (!tsSec) return "—";
  return new Date(tsSec * 1000).toLocaleString();
}

function formatDate(tsSec?: number | null) {
  if (!tsSec) return "—";
  return new Date(tsSec * 1000).toLocaleDateString();
}

export function PortalDossierPage() {
  const { id } = useParams();
  const dossierId = Number(id);

  const [detail, setDetail] = useState<DossierDetail | null>(null);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await es.api.fetch(`/api/dossiers/${dossierId}`);
        const docsRes = await es.api.fetch(`/api/dossiers/${dossierId}/documents`);

        if (res.ok) {
          const json = await res.json();
          setDetail(json.data);
        } else {
          setError("Dossier niet gevonden of geen toegang.");
        }

        if (docsRes.ok) {
          const json = await docsRes.json();
          setDocs(json.data);
        }
      } catch (err) {
        console.error(err);
        setError("Er is een fout opgetreden bij het laden van de gegevens.");
      } finally {
        setLoading(false);
      }
    })();
  }, [dossierId]);

  const reportDocs = useMemo(() => docs.filter((d) => d.docType === "report"), [docs]);
  const labelDocs = useMemo(() => docs.filter((d) => d.docType === "energy_label"), [docs]);

  if (loading) {
    return <div className="mx-auto max-w-5xl px-6 py-10 text-sm text-black/70">Laden…</div>;
  }

  if (error || !detail) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-10">
        <a className="text-sm underline" href="/portal">Terug</a>
        <div className="mt-6 rounded-2xl border border-black/10 bg-white p-6 text-sm text-black/70">
          {error || "Dossier niet gevonden."}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <a className="text-sm underline" href="/portal">
        Terug naar portaal
      </a>

      <div className="mt-6 rounded-2xl border border-black/10 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-black">Dossier #{detail.dossier.id}</h1>
            <p className="mt-1 text-sm text-black/70">{detail.dossier.address}</p>
          </div>
          <div className="rounded-xl bg-black/5 px-3 py-2 text-sm text-black">
            Status: <span className="font-medium">{detail.dossier.status}</span>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-black/10 p-4">
            <div className="text-sm font-medium text-black">Inspectie</div>
            <div className="mt-2 text-sm text-black/70">Gepland: {formatDateTime(detail.inspection?.scheduledAt)}</div>
          </div>
          <div className="rounded-2xl border border-black/10 p-4">
            <div className="text-sm font-medium text-black">Energielabel</div>
            <div className="mt-2 text-sm text-black/70">
              Certificatiedatum: {formatDate(detail.certification?.certifiedAt)}
              <br />
              Geldig tot: {formatDate(detail.certification?.expiresAt)}
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-black/10 p-4">
            <div className="text-sm font-medium text-black">Rapportage</div>
            <div className="mt-3 grid gap-2">
              {reportDocs.length === 0 ? (
                <div className="text-sm text-black/70">Nog niet beschikbaar.</div>
              ) : (
                reportDocs.map((d) => (
                  <a
                    key={d.id}
                    href={d.downloadUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-medium text-black underline underline-offset-4"
                  >
                    {d.title}
                  </a>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-black/10 p-4">
            <div className="text-sm font-medium text-black">Energielabel (PDF)</div>
            <div className="mt-3 grid gap-2">
              {labelDocs.length === 0 ? (
                <div className="text-sm text-black/70">Nog niet beschikbaar.</div>
              ) : (
                labelDocs.map((d) => (
                  <a
                    key={d.id}
                    href={d.downloadUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-medium text-black underline underline-offset-4"
                  >
                    {d.title}
                  </a>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Debug view for other documents (if any) */}
        {docs.length > (reportDocs.length + labelDocs.length) && (
          <div className="mt-6">
            <div className="text-sm font-medium text-black">Overige documenten</div>
            <div className="mt-3 grid gap-2">
              {docs
                .filter((d) => d.docType !== "report" && d.docType !== "energy_label")
                .map((d) => (
                  <div key={d.id} className="flex items-center justify-between rounded-xl border border-black/10 p-3">
                    <div>
                      <div className="text-sm font-medium text-black">{d.title}</div>
                      <div className="text-xs text-black/60">
                        {new Date(d.createdAt * 1000).toLocaleDateString()}
                      </div>
                    </div>
                    <a
                      href={d.downloadUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-medium text-black underline underline-offset-4"
                    >
                      Downloaden
                    </a>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
