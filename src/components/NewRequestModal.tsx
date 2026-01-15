import { useState } from "react";
import { es } from "../api/edgesparkClient";
import { Modal } from "./ui/Modal";
import { Input } from "./ui/Input";
import { Select } from "./ui/Select";
import { Textarea } from "./ui/Textarea";
import { Button } from "./ui/Button";

interface NewRequestModalProps {
  open: boolean;
  onClose: () => void;
  email: string;
  name: string;
}

type FormData = {
  street: string;
  city: string;
  propertyType: string;
  serviceType: string;
  remarks: string;
};

export function NewRequestModal({ open, onClose, email, name }: NewRequestModalProps) {
  const [form, setForm] = useState<FormData>({
    street: "",
    city: "",
    propertyType: "",
    serviceType: "",
    remarks: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isValid = form.street.trim() && form.city.trim() && form.propertyType && form.serviceType;

  async function handleSubmit() {
    if (!isValid) {
      setError("Vul alle verplichte velden in.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await es.api.fetch("/api/dossiers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicantName: name,
          applicantEmail: email,
          applicantPhone: "", // Can be added if needed
          street: form.street,
          city: form.city,
          propertyType: form.propertyType,
          serviceType: form.serviceType,
          remarks: form.remarks,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setError(errData.error || "Er ging iets mis bij het aanmaken van je aanvraag.");
        return;
      }

      const json = await res.json();
      window.location.href = `/portal/dossiers/${json.data.id}`;
    } catch (err) {
      console.error("Error submitting request:", err);
      setError("Er is een onverwachte fout opgetreden. Probeer het opnieuw.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        if (!loading) {
          onClose();
          setForm({ street: "", city: "", propertyType: "", serviceType: "", remarks: "" });
          setError(null);
        }
      }}
      title="Nieuwe aanvraag"
    >
      <div className="space-y-4">
        <p className="text-sm text-slate-600">
          Je e-mailadres en naam zijn al ingevuld. Vul alleen de pand- en dienst gegevens in.
        </p>

        <div className="grid gap-1">
          <label className="text-sm font-medium text-slate-900">E-mail</label>
          <Input value={email} disabled />
        </div>

        <div className="grid gap-1">
          <label className="text-sm font-medium text-slate-900">Naam</label>
          <Input value={name} disabled />
        </div>

        <div className="grid gap-1 sm:grid-cols-2 sm:gap-3">
          <div className="grid gap-1">
            <label className="text-sm font-medium text-slate-900">Straat & Huisnummer *</label>
            <Input
              value={form.street}
              onChange={(e) => setForm({ ...form, street: e.target.value })}
              placeholder="Bijv: Kerkstraat 42"
            />
          </div>
          <div className="grid gap-1">
            <label className="text-sm font-medium text-slate-900">Woonplaats *</label>
            <Input
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              placeholder="Bijv: Amsterdam"
            />
          </div>
        </div>

        <div className="grid gap-1 sm:grid-cols-2 sm:gap-3">
          <div className="grid gap-1">
            <label className="text-sm font-medium text-slate-900">Type pand *</label>
            <Select
              value={form.propertyType}
              onChange={(e) => setForm({ ...form, propertyType: e.target.value })}
            >
              <option value="">Kies…</option>
              <option value="Appartement">Appartement</option>
              <option value="Woning">Woning</option>
              <option value="Bedrijfspand">Bedrijfspand</option>
              <option value="Overig">Overig</option>
            </Select>
          </div>
          <div className="grid gap-1">
            <label className="text-sm font-medium text-slate-900">Type dienst *</label>
            <Select
              value={form.serviceType}
              onChange={(e) => setForm({ ...form, serviceType: e.target.value })}
            >
              <option value="">Kies…</option>
              <option value="Energielabel">Energielabel</option>
              <option value="Energieadvies">Energieadvies</option>
              <option value="Alleen inspectie">Alleen inspectie</option>
            </Select>
          </div>
        </div>

        <div className="grid gap-1">
          <label className="text-sm font-medium text-slate-900">Opmerkingen</label>
          <Textarea
            rows={3}
            value={form.remarks}
            onChange={(e) => setForm({ ...form, remarks: e.target.value })}
            placeholder="Optioneel…"
          />
        </div>

        {error && <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</div>}

        <div className="flex items-center justify-end gap-3 pt-4">
          <button
            onClick={onClose}
            disabled={loading}
            className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-50 transition-all disabled:opacity-50"
          >
            Annuleren
          </button>
          <Button onClick={handleSubmit} disabled={!isValid || loading}>
            {loading ? "Bezig…" : "Aanvraag indienen"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
