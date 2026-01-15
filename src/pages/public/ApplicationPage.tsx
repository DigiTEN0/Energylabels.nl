import { useEffect, useMemo, useState } from "react";
import { es } from "../../api/edgesparkClient";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Select } from "../../components/ui/Select";
import { Textarea } from "../../components/ui/Textarea";
import { Modal } from "../../components/ui/Modal";

type ApplicationDraft = {
  applicantName: string;
  applicantEmail: string;
  applicantPhone: string;
  street: string;
  city: string;
  propertyType: string;
  serviceType: string;
  remarks?: string;
};

const DRAFT_KEY = "energylabel:pendingApplication";

type AuthStep = "idle" | "working" | "error";

function normalizeAuthError(err: unknown): string {
  if (!err) return "Onbekende fout";
  if (typeof err === "string") return err;
  if (err instanceof Error) return err.message;
  try {
    return JSON.stringify(err);
  } catch {
    return "Onbekende fout";
  }
}

function looksLikeAccountExists(message: string) {
  return (
    message.includes("USER_ALREADY_EXISTS") ||
    message.includes("ACCOUNT_EXISTS") ||
    message.toLowerCase().includes("already") ||
    message.toLowerCase().includes("exists")
  );
}

export function ApplicationPage() {
  const [draft, setDraft] = useState<ApplicationDraft>(() => {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) {
      return {
        applicantName: "",
        applicantEmail: "",
        applicantPhone: "",
        street: "",
        city: "",
        propertyType: "",
        serviceType: "",
        remarks: "",
      };
    }

    try {
      return JSON.parse(raw) as ApplicationDraft;
    } catch {
      return {
        applicantName: "",
        applicantEmail: "",
        applicantPhone: "",
        street: "",
        city: "",
        propertyType: "",
        serviceType: "",
        remarks: "",
      };
    }
  });

  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<AuthStep>("idle");
  const [error, setError] = useState<string | null>(null);

  const isValid = useMemo(() => {
    return (
      draft.applicantName.trim() &&
      draft.applicantEmail.trim() &&
      draft.applicantPhone.trim() &&
      draft.street.trim() &&
      draft.city.trim() &&
      draft.propertyType.trim() &&
      draft.serviceType.trim()
    );
  }, [draft]);

  async function createDossierAndGo() {
    const res = await es.api.fetch("/api/dossiers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draft),
    });

    if (!res.ok) {
      setError("Er ging iets mis bij het aanmaken van je dossier.");
      setStep("error");
      return;
    }

    const json = await res.json();
    localStorage.removeItem(DRAFT_KEY);
    window.location.href = `/portal/dossiers/${json.data.id}`;
  }

  async function hardSignOut() {
    try {
      await es.auth.signOut();
    } finally {
      // Clear persisted UI state so we never mix accounts in the same browser
      localStorage.removeItem("energylabel-auth");
    }
  }

  async function submit() {
    setError(null);

    if (!isValid) {
      setError("Vul alle verplichte velden in.");
      return;
    }

    // Bewaar draft altijd (veiligheid bij refresh/terugknop)
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));

    const session = await es.auth.getSession();

    // Belangrijk: als je al bent ingelogd in deze browser, móet het account passen bij het ingevulde e-mailadres.
    // Anders krijg je precies het probleem dat je beschrijft: je komt in het portaal van een ander account.
    const draftEmail = draft.applicantEmail.trim().toLowerCase();
    const sessionEmail = (session.data?.user?.email ?? "").trim().toLowerCase();

    if (session.data?.user) {
      if (!sessionEmail || (draftEmail && draftEmail !== sessionEmail)) {
        // We wisselen bewust van account: uitloggen en daarna pas account aanmaken/inloggen.
        await hardSignOut();
        setOpen(true);
        return;
      }

      await createDossierAndGo();
      return;
    }

    // Account verplicht: pas NA invullen
    setOpen(true);
  }

  async function finishAuthAndSubmit() {
    setError(null);

    if (!password.trim()) {
      setError("Kies een wachtwoord om je aanvraag te verzenden.");
      return;
    }

    setStep("working");

    const email = draft.applicantEmail.trim();
    const name = draft.applicantName.trim();

    try {
      // Force clean state: if some session still exists for a different account, clear it first.
      const existing = await es.auth.getSession();
      const existingEmail = (existing.data?.user?.email ?? "").trim().toLowerCase();
      if (existing.data?.user && existingEmail && existingEmail !== email.toLowerCase()) {
        await hardSignOut();
      }

      // Probeer eerst account aan te maken
      try {
        await es.auth.signUp.email({ name, email, password });
      } catch (err) {
        const msg = normalizeAuthError(err);
        if (looksLikeAccountExists(msg)) {
          // Bestaat al, probeer in te loggen
          await es.auth.signIn.email({ email, password });
        } else {
          throw err;
        }
      }

      // Wacht heel even tot de sessie overal is doorgesijpeld
      await new Promise((resolve) => setTimeout(resolve, 800));

      // Controleer of we nu echt een sessie hebben
      const session = await es.auth.getSession();
      if (!session.data?.user) {
        setError("Inloggen lukt niet. Controleer je wachtwoord of probeer het later opnieuw.");
        setStep("error");
        return;
      }

      // Dossier aanmaken
      const res = await es.api.fetch("/api/dossiers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        setError(errJson.error || "Er ging iets mis bij het aanmaken van je dossier.");
        setStep("error");
        return;
      }

      const json = await res.json();
      localStorage.removeItem(DRAFT_KEY);
      
      // Directe redirect naar het dossier
      window.location.href = `/portal/dossiers/${json.data.id}`;
    } catch (err) {
      console.error("Auth/Submit error", err);
      setError("Er is een onverwachte fout opgetreden. Probeer het opnieuw.");
      setStep("error");
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight text-black">Aanvraag energielabel</h1>
      <p className="mt-2 text-sm text-black/70">
        Vul je aanvraag in. Je maakt daarna in één stap je account aan en volgt alles in je klantportaal.
      </p>

      <div className="mt-8 grid gap-4 rounded-2xl border border-black/10 bg-white p-6 shadow-sm">
        <div className="grid gap-1">
          <label className="text-sm font-medium">Naam *</label>
          <Input value={draft.applicantName} onChange={(e) => setDraft({ ...draft, applicantName: e.target.value })} />
        </div>

        <div className="grid gap-1 sm:grid-cols-2 sm:gap-4">
          <div className="grid gap-1">
            <label className="text-sm font-medium">E-mail *</label>
            <Input type="email" value={draft.applicantEmail} onChange={(e) => setDraft({ ...draft, applicantEmail: e.target.value })} />
          </div>
          <div className="grid gap-1">
            <label className="text-sm font-medium">Telefoon *</label>
            <Input value={draft.applicantPhone} onChange={(e) => setDraft({ ...draft, applicantPhone: e.target.value })} />
          </div>
        </div>

        <div className="grid gap-1 sm:grid-cols-2 sm:gap-4">
          <div className="grid gap-1">
            <label className="text-sm font-medium">Straat *</label>
            <Input value={draft.street} onChange={(e) => setDraft({ ...draft, street: e.target.value })} />
          </div>
          <div className="grid gap-1">
            <label className="text-sm font-medium">Woonplaats *</label>
            <Input value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} />
          </div>
        </div>

        <div className="grid gap-1 sm:grid-cols-2 sm:gap-4">
          <div className="grid gap-1">
            <label className="text-sm font-medium">Type pand *</label>
            <Select value={draft.propertyType} onChange={(e) => setDraft({ ...draft, propertyType: e.target.value })}>
              <option value="">Kies…</option>
              <option value="Appartement">Appartement</option>
              <option value="Woning">Woning</option>
              <option value="Bedrijfspand">Bedrijfspand</option>
              <option value="Overig">Overig</option>
            </Select>
          </div>
          <div className="grid gap-1">
            <label className="text-sm font-medium">Type dienst *</label>
            <Select value={draft.serviceType} onChange={(e) => setDraft({ ...draft, serviceType: e.target.value })}>
              <option value="">Kies…</option>
              <option value="Energielabel">Energielabel</option>
              <option value="Energieadvies">Energieadvies</option>
              <option value="Alleen inspectie">Alleen inspectie</option>
            </Select>
          </div>
        </div>

        <div className="grid gap-1">
          <label className="text-sm font-medium">Opmerkingen</label>
          <Textarea rows={4} value={draft.remarks} onChange={(e) => setDraft({ ...draft, remarks: e.target.value })} />
        </div>

        {error ? <div className="text-sm text-red-600">{error}</div> : null}

        <div className="flex items-center justify-between gap-3">
          <a href="/login" className="text-sm text-black/70 underline underline-offset-4">
            Al een account? Inloggen
          </a>
          <Button onClick={submit} disabled={!isValid}>
            Aanvraag verzenden
          </Button>
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => {
          setOpen(false);
          setPassword("");
          setStep("idle");
        }}
        title="Account aanmaken"
      >
        <p className="text-sm text-black/70">
          Kies alleen nog een wachtwoord. Je e-mailadres is alvast ingevuld.
        </p>

        <div className="mt-4 grid gap-3">
          <div className="grid gap-1">
            <label className="text-sm font-medium">E-mail</label>
            <Input value={draft.applicantEmail} disabled />
          </div>
          <div className="grid gap-1">
            <label className="text-sm font-medium">Wachtwoord</label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Kies een wachtwoord"
            />
            <div className="text-xs text-black/60">Tip: gebruik minimaal 8 tekens.</div>
          </div>

          {error ? <div className="text-sm text-red-600">{error}</div> : null}

          <div className="flex items-center justify-end gap-2">
            <button
              className="rounded-xl border border-black/15 bg-white px-4 py-2 text-sm font-medium text-black hover:bg-black/5"
              onClick={() => {
                setOpen(false);
                setPassword("");
                setStep("idle");
              }}
              disabled={step === "working"}
            >
              Annuleren
            </button>
            <Button onClick={finishAuthAndSubmit} disabled={step === "working"}>
              {step === "working" ? "Bezig…" : "Account aanmaken & verzenden"}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// Fallback route (bijv. als iemand rechtstreeks deze URL opent)
export function ApplicationFinalizePage() {
  const [status, setStatus] = useState<"working" | "done" | "error">("working");

  // Fallback route (bijv. als iemand rechtstreeks deze URL opent)
  // In de normale flow maken we het dossier al direct na signup/signin aan.
  // Deze pagina probeert het nog 1x met wat er in localStorage staat.
  //
  // NB: useEffect i.p.v. useState (anders kan dit onvoorspelbaar gedrag geven).
  //
  useEffect(() => {
    (async () => {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) {
        window.location.href = "/portal";
        return;
      }

      const session = await es.auth.getSession();
      if (!session.data?.user) {
        window.location.href = "/login?redirect=/aanvraag/afgerond";
        return;
      }

      const draft = JSON.parse(raw) as ApplicationDraft;

      const res = await es.api.fetch("/api/dossiers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });

      if (!res.ok) {
        setStatus("error");
        return;
      }

      const json = await res.json();
      localStorage.removeItem(DRAFT_KEY);
      setStatus("done");
      window.location.href = `/portal/dossiers/${json.data.id}`;
    })();
  }, []);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-6">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold text-black">Aanvraag afronden…</h1>
        <p className="mt-2 text-sm text-black/70">
          {status === "working" && "Je dossier wordt aangemaakt."}
          {status === "done" && "Je wordt doorgestuurd naar je klantportaal."}
          {status === "error" && "Er ging iets mis. Probeer het opnieuw."}
        </p>
      </div>
    </div>
  );
}
