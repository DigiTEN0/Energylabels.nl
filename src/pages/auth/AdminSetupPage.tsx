import { useState } from "react";
import { es } from "../../api/edgesparkClient";
import { Button } from "../../components/ui/Button";

const ADMIN_EMAIL = "admin@gmail.com";
const ADMIN_PASSWORD = "admin123";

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

export function AdminSetupPage() {
  const [step, setStep] = useState<"idle" | "working" | "done" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  async function hardSignOut() {
    try {
      await es.auth.signOut();
    } finally {
      localStorage.removeItem("energylabel-auth");
    }
  }

  async function createOrLoginAdmin() {
    setError(null);
    setStep("working");

    // Force clean state: never reuse an existing session when provisioning admin.
    await hardSignOut();

    try {
      await es.auth.signUp.email({ name: "Admin", email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
    } catch (err) {
      const msg = normalizeAuthError(err);

      // If already exists, just login with the known password.
      if (looksLikeAccountExists(msg)) {
        try {
          await es.auth.signIn.email({ email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
        } catch {
          setError(
            "Het admin-account bestaat al, maar het wachtwoord is anders dan verwacht. Reset het wachtwoord of maak het account opnieuw aan in de gebruikersomgeving."
          );
          setStep("error");
          return;
        }
      } else {
        setError("Admin-account aanmaken lukt niet. " + msg);
        setStep("error");
        return;
      }
    }

    // Ensure backend profile is created (and role becomes admin via email match).
    await es.api.fetch("/api/me");

    setStep("done");
    window.location.href = "/crm";
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <div className="rounded-[2rem] border border-black/10 bg-white p-7 shadow-sm">
        <div className="text-xs font-semibold text-black/60">Setup</div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-black">Admin account</h1>
        <p className="mt-3 text-sm text-black/70">
          Deze pagina maakt het vaste admin-account aan (of logt erop in) zodat je het CRM kunt openen.
        </p>

        <div className="mt-6 rounded-2xl border border-black/10 bg-black/[0.03] p-5 text-sm text-black">
          <div className="font-medium">Vaste gegevens</div>
          <div className="mt-2 text-black/70">E-mail: {ADMIN_EMAIL}</div>
          <div className="text-black/70">Wachtwoord: {ADMIN_PASSWORD}</div>
        </div>

        {error ? <div className="mt-4 text-sm text-red-600">{error}</div> : null}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button onClick={createOrLoginAdmin} disabled={step === "working"}>
            {step === "working" ? "Bezig…" : "Admin activeren"}
          </Button>
          <a href="/" className="text-sm text-black/70 underline underline-offset-4">
            Terug naar home
          </a>
        </div>

        <div className="mt-6 text-xs text-black/60">
          Tip: gebruik deze pagina alleen één keer (daarna kun je normaal inloggen).
        </div>
      </div>
    </div>
  );
}
