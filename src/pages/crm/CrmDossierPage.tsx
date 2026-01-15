import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { es } from "../../api/edgesparkClient";
import { useAuthStore } from "../../store/authStore";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";

type Detail = {
  dossier: any;
  assignment: any | null;
  inspection: any | null;
  certification: any | null;
};

type Doc = {
  id: number;
  title: string;
  docType: string;
  visibility: string;
  version: number;
  createdAt: number;
  downloadUrl: string;
};

const STATUSES = [
  "Nieuwe aanvraag",
  "In behandeling",
  "Inspectie gepland",
  "Inspectie uitgevoerd",
  "Rapportage afgerond",
  "Energielabel gecertificeerd",
] as const;

function toDateTimeLocal(tsSec: number) {
  const d = new Date(tsSec * 1000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function CrmDossierPage() {
  const { profile } = useAuthStore();
  const { id } = useParams();
  const dossierId = Number(id);

  const [detail, setDetail] = useState<Detail | null>(null);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);

  const [schedule, setSchedule] = useState({
    dateTime: "",
    inspectorUserId: "",
    reason: "",
  });

  async function load() {
    const res = await es.api.fetch(`/api/dossiers/${dossierId}`);
    // Fetch all documents for CRM (staff)
    const docsRes = await es.api.fetch(`/api/dossiers/${dossierId}/documents`);

    if (res.ok) setDetail((await res.json()).data);
    if (docsRes.ok) setDocs((await docsRes.json()).data);

    if (profile?.role === "admin" || profile?.role === "support") {
      const emp = await es.api.fetch("/api/admin/employees?status=active");
      if (emp.ok) setEmployees((await emp.json()).data);
    }
  }

  useEffect(() => {
    load();
  }, [dossierId]);

  const inspectors = useMemo(
    () => employees.filter((e) => e.role === "inspector"),
    [employees]
  );

  async function changeStatus(toStatus: (typeof STATUSES)[number]) {
    await es.api.fetch(`/api/crm/dossiers/${dossierId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toStatus }),
    });
    await load();
  }

  async function scheduleInspection() {
    if (!schedule.dateTime || !schedule.inspectorUserId) return;
    const tsSec = Math.floor(new Date(schedule.dateTime).getTime() / 1000);
    await es.api.fetch(`/api/crm/dossiers/${dossierId}/inspection/schedule`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scheduledAt: tsSec,
        address: detail?.dossier.address,
        inspectorUserId: schedule.inspectorUserId,
        rescheduleReason: schedule.reason || undefined,
      }),
    });
    await load();
  }

  async function uploadDoc(file: File, docType: Doc["docType"], visibility: Doc["visibility"], title: string) {
    setUploading(true);
    try {
      const presign = await es.api.fetch(`/api/dossiers/${dossierId}/documents/presign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          docType,
          title,
          visibility,
          contentType: file.type || "application/octet-stream",
        }),
      });
      if (!presign.ok) {
        alert("Fout bij het voorbereiden van de upload.");
        return;
      }
      const p = await presign.json();

      // Direct PUT to storage
      const uploadRes = await fetch(p.uploadUrl, {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": file.type || "application/octet-stream",
        },
      });

      if (!uploadRes.ok) {
        alert("Fout bij het uploaden naar de opslag.");
        return;
      }

      const confirmRes = await es.api.fetch(`/api/dossiers/${dossierId}/documents/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: p.path,
          docType,
          title,
          visibility,
          version: p.version,
        }),
      });

      if (!confirmRes.ok) {
        alert("Fout bij het bevestigen van het document.");
        return;
      }

      await load();
    } catch (err) {
      console.error(err);
      alert("Er is een onverwachte fout opgetreden bij het uploaden.");
    } finally {
      setUploading(false);
    }
  }

  async function certify() {
    await es.api.fetch(`/api/crm/dossiers/${dossierId}/certify`, { method: "POST" });
    await load();
  }

  if (!detail) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-10">
        <a className="text-sm underline" href="/crm">
          Terug
        </a>
        <div className="mt-6 rounded-2xl border border-black/10 bg-white p-6 text-sm text-black/70">
          Laden…
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <a className="text-sm underline" href="/crm">
        Terug naar CRM
      </a>

      <div className="mt-6 rounded-2xl border border-black/10 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-black">Dossier #{detail.dossier.id}</h1>
            <p className="mt-1 text-sm text-black/70">{detail.dossier.address}</p>
            <p className="mt-1 text-sm text-black/70">Klant: {detail.dossier.applicantName}</p>
          </div>
          <div className="rounded-xl bg-black/5 px-3 py-2 text-sm text-black">
            Status: <span className="font-medium">{detail.dossier.status}</span>
          </div>
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-black/10 p-4">
            <div className="text-sm font-medium text-black">Workflow status</div>
            <div className="mt-3 flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  className={
                    "rounded-xl border px-3 py-2 text-sm transition " +
                    (detail.dossier.status === s
                      ? "border-black bg-black text-white"
                      : "border-black/15 bg-white text-black hover:border-black/25")
                  }
                  onClick={() => changeStatus(s)}
                  type="button"
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="mt-2 text-xs text-black/60">
              Inspecteurs kunnen alleen vooruit (Inspectie uitgevoerd → Rapportage afgerond). Admin/support beheert de volledige flow.
            </div>
          </div>

          {(profile?.role === "admin" || profile?.role === "support") && profile?.employeeStatus === "active" ? (
            <div className="rounded-2xl border border-black/10 p-4">
              <div className="text-sm font-medium text-black">Inspectie inplannen</div>
              <div className="mt-3 grid gap-3">
                <div className="grid gap-1">
                  <label className="text-sm font-medium">Datum & tijd</label>
                  <Input
                    type="datetime-local"
                    value={schedule.dateTime}
                    onChange={(e) => setSchedule({ ...schedule, dateTime: e.target.value })}
                  />
                </div>
                <div className="grid gap-1">
                  <label className="text-sm font-medium">Inspecteur</label>
                  <Select
                    value={schedule.inspectorUserId}
                    onChange={(e) => setSchedule({ ...schedule, inspectorUserId: e.target.value })}
                  >
                    <option value="">Kies…</option>
                    {inspectors.map((i) => (
                      <option key={i.userId} value={i.userId}>
                        {i.email}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="grid gap-1">
                  <label className="text-sm font-medium">Reden herplanning (verplicht bij wijziging)</label>
                  <Input value={schedule.reason} onChange={(e) => setSchedule({ ...schedule, reason: e.target.value })} />
                </div>
                <Button onClick={scheduleInspection}>Inspectie opslaan</Button>
                <div className="text-xs text-black/60">
                  Huidig: {detail.inspection?.scheduledAt ? toDateTimeLocal(detail.inspection.scheduledAt) : "—"}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-black/10 p-4">
              <div className="text-sm font-medium text-black">Inspectie</div>
              <div className="mt-2 text-sm text-black/70">
                Gepland: {detail.inspection?.scheduledAt ? toDateTimeLocal(detail.inspection.scheduledAt) : "—"}
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-black/10 p-4">
            <div className="text-sm font-medium text-black">Documenten uploaden</div>
            <div className="mt-3 grid gap-3">
              {[
                ["Inspectieresultaten", "inspection_result"],
                ["Rapportage", "report"],
                ["Energielabel PDF", "energy_label"],
              ].map(([label, type]) => (
                <div key={type as string} className="rounded-xl border border-black/10 p-3">
                  <div className="text-sm font-medium text-black">{label as string}</div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <input
                      type="file"
                      className="hidden"
                      id={`file-${type}`}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          // Labels and reports are for customers, inspection results are internal
                          const visibility = type === "inspection_result" ? "internal" : "customer";
                          uploadDoc(file, type as any, visibility, label as string);
                        }
                      }}
                    />
                    <label
                      htmlFor={`file-${type}`}
                      className="cursor-pointer rounded-xl bg-black px-3 py-1.5 text-xs font-medium text-white hover:bg-black/90"
                    >
                      {uploading ? "Bezig..." : "Uploaden"}
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-black/10 p-4">
            <div className="text-sm font-medium text-black">Certificering</div>
            <div className="mt-3">
              {detail.certification ? (
                <div className="text-sm text-black/70">
                  Gecertificeerd op: {new Date(detail.certification.certifiedAt * 1000).toLocaleDateString()}
                  <br />
                  Geldig tot: {new Date(detail.certification.expiresAt * 1000).toLocaleDateString()}
                </div>
              ) : (
                <div className="grid gap-3">
                  <p className="text-sm text-black/70">
                    Zodra de rapportage klaar is kun je het energielabel officieel certificeren.
                  </p>
                  <Button onClick={certify} disabled={detail.dossier.status !== "Rapportage afgerond"}>
                    Nu certificeren
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6">
          <div className="text-sm font-medium text-black">Documenten overzicht</div>
          <div className="mt-3 grid gap-2">
            {docs.length === 0 ? (
              <div className="text-sm text-black/70">Geen documenten gevonden.</div>
            ) : (
              docs.map((d) => (
                <div key={d.id} className="flex items-center justify-between rounded-xl border border-black/10 p-3">
                  <div>
                    <div className="text-sm font-medium text-black">{d.title}</div>
                    <div className="text-xs text-black/60">
                      {d.docType} • Versie {d.version} • {new Date(d.createdAt * 1000).toLocaleString()}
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
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
