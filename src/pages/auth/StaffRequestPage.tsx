import { useEffect, useRef, useState } from "react";
import { es } from "../../api/edgesparkClient";
import { Button } from "../../components/ui/Button";
import { useAuthStore } from "../../store/authStore";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { ArrowLeft, CheckCircle2, Clock } from "lucide-react";

type StepType = "choice" | "login" | "register" | "role-select" | "pending" | "done";

export function StaffRequestPage() {
  const { user, setUser, setProfile, profile } = useAuthStore();
  const [step, setStep] = useState<StepType>("choice");
  const [role, setRole] = useState<"inspector" | "support">("inspector");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loginContainerRef = useRef<HTMLDivElement>(null);
  const loginRenderedRef = useRef(false);
  const [loginReady, setLoginReady] = useState(false);

  // Render login UI when on login step
  useEffect(() => {
    if (step !== "login" || loginRenderedRef.current || !loginContainerRef.current || user) return;
    loginRenderedRef.current = true;

    es.auth.renderAuthUI(loginContainerRef.current, {
      redirectTo: "/staff/request",
      labels: {
        signIn: {
          title: "Inloggen",
          subtitle: "Log in met je account",
          emailPlaceholder: "E-mail",
          passwordPlaceholder: "Wachtwoord",
          loginButton: "Inloggen",
          forgotPassword: "Wachtwoord vergeten?",
          signUpPrompt: "Nog geen account?",
          toggleToSignUp: "Registreren",
        },
      },
      onLogin: async (loggedInUser) => {
        setUser({ id: loggedInUser.id, email: loggedInUser.email, name: loggedInUser.name });
        setProfile(null);
      },
    });

    setLoginReady(true);
  }, [step, user, setUser, setProfile]);

  // Auto-redirect if already logged in
  useEffect(() => {
    if (user) {
      if (profile?.role === "inspector" || profile?.role === "support") {
        setStep(profile.employeeStatus === "active" ? "done" : "pending");
      } else {
        setStep("role-select");
      }
    }
  }, [user, profile]);

  async function submitRoleRequest() {
    setLoading(true);
    setError(null);
    try {
      const res = await es.api.fetch("/api/employee/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      });
      if (res.ok) {
        const json = await res.json();
        setProfile(json.profile);
        setStep("pending");
      } else {
        setError("Er ging iets mis bij je aanvraag.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister() {
    setError(null);
    if (!name.trim() || !email.trim() || !password.trim()) {
      setError("Vul alle velden in.");
      return;
    }
    if (password.length < 8) {
      setError("Wachtwoord moet minimaal 8 tekens zijn.");
      return;
    }

    setLoading(true);
    try {
      await es.auth.signUp.email({ name, email, password });
      
      // Wait for session
      await new Promise((resolve) => setTimeout(resolve, 800));
      
      // Verify session
      const session = await es.auth.getSession();
      if (session.data?.user) {
        setUser({ id: session.data.user.id, email: session.data.user.email, name: session.data.user.name });
        setStep("role-select");
      } else {
        setError("Account aangemaakt maar inloggen lukte niet. Probeer opnieuw in te loggen.");
      }
    } catch (err: any) {
      const msg = err?.message || "Accountaanmaak mislukt";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  // Initial choice step
  if (step === "choice") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center px-6 py-12">
        <div className="mx-auto max-w-lg w-full">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-slate-900">Medewerker Toegang</h1>
            <p className="mt-3 text-slate-600">
              Heb je al een account of wil je een nieuw account aanmaken?
            </p>
          </div>

          <div className="grid gap-4">
            <button
              onClick={() => setStep("login")}
              className="rounded-lg border-2 border-slate-200 bg-white p-6 hover:border-emerald-600 hover:bg-emerald-50 transition-all text-left"
            >
              <h3 className="text-lg font-bold text-slate-900">Ik heb al een account</h3>
              <p className="mt-2 text-sm text-slate-600">Log in en vraag medewerkerstoegang aan</p>
              <div className="mt-4 inline-flex items-center px-4 py-2 rounded-lg bg-slate-100 text-slate-700 font-medium text-sm hover:bg-slate-200">
                Inloggen →
              </div>
            </button>

            <button
              onClick={() => setStep("register")}
              className="rounded-lg border-2 border-slate-200 bg-white p-6 hover:border-emerald-600 hover:bg-emerald-50 transition-all text-left"
            >
              <h3 className="text-lg font-bold text-slate-900">Nieuw account</h3>
              <p className="mt-2 text-sm text-slate-600">Maak een account aan en vraag toegang aan</p>
              <div className="mt-4 inline-flex items-center px-4 py-2 rounded-lg bg-emerald-700 text-white font-medium text-sm hover:bg-emerald-800">
                Registreren →
              </div>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Login step
  if (step === "login") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center px-6 py-12">
        <div className="mx-auto max-w-md w-full rounded-xl border border-slate-200 bg-white p-8 shadow-lg">
          <button
            onClick={() => setStep("choice")}
            className="mb-6 flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Terug
          </button>

          <h1 className="text-2xl font-bold text-slate-900">Inloggen</h1>
          <p className="mt-2 text-slate-600">Gebruik je bestaande account</p>

          <div ref={loginContainerRef} className="mt-6" />

          <p className="mt-6 text-center text-xs text-slate-600">
            Nog geen account?{" "}
            <button onClick={() => setStep("register")} className="font-semibold text-slate-900 underline">
              Registreren
            </button>
          </p>
        </div>
      </div>
    );
  }

  // Register step
  if (step === "register") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center px-6 py-12">
        <div className="mx-auto max-w-md w-full rounded-xl border border-slate-200 bg-white p-8 shadow-lg max-h-screen overflow-y-auto">
          <button
            onClick={() => setStep("choice")}
            className="mb-6 flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Terug
          </button>

          <h1 className="text-2xl font-bold text-slate-900">Account Aanmaken</h1>
          <p className="mt-2 text-slate-600">Maak een account aan om toegang aan te vragen</p>

          <div className="mt-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-slate-900">Naam *</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Je volledige naam"
                disabled={loading}
              />
            </div>

            <div>
              <label className="text-sm font-medium text-slate-900">E-mail *</label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="je@bedrijf.nl"
                disabled={loading}
              />
            </div>

            <div>
              <label className="text-sm font-medium text-slate-900">Wachtwoord *</label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimaal 8 tekens"
                disabled={loading}
              />
              <p className="mt-1 text-xs text-slate-500">Minimaal 8 tekens</p>
            </div>

            {error && <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</div>}

            <Button onClick={handleRegister} disabled={loading} className="w-full">
              {loading ? "Bezig…" : "Account Aanmaken"}
            </Button>
          </div>

          <p className="mt-6 text-center text-xs text-slate-600">
            Al een account?{" "}
            <button onClick={() => setStep("login")} className="font-semibold text-slate-900 underline">
              Inloggen
            </button>
          </p>
        </div>
      </div>
    );
  }

  // Role selection step
  if (step === "role-select") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center px-6 py-12">
        <div className="mx-auto max-w-2xl w-full rounded-xl border border-slate-200 bg-white p-8 shadow-lg">
          <h1 className="text-3xl font-bold text-slate-900">Kies je Rol</h1>
          <p className="mt-3 text-lg text-slate-600">
            Je aanvraag wordt beoordeeld door een beheerder.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <button
              onClick={() => setRole("inspector")}
              className={`rounded-lg border-2 p-6 transition-all text-left ${
                role === "inspector"
                  ? "border-emerald-600 bg-emerald-50"
                  : "border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50"
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Inspecteur</h3>
                  <p className="mt-2 text-sm text-slate-600">
                    Voer inspecties uit en beheer je toegewezen dossiers.
                  </p>
                </div>
                <div
                  className={`mt-1 w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    role === "inspector" ? "border-emerald-600 bg-emerald-600" : "border-slate-300"
                  }`}
                >
                  {role === "inspector" && (
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
              </div>
            </button>

            <button
              onClick={() => setRole("support")}
              className={`rounded-lg border-2 p-6 transition-all text-left ${
                role === "support"
                  ? "border-emerald-600 bg-emerald-50"
                  : "border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50"
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Support / Backoffice</h3>
                  <p className="mt-2 text-sm text-slate-600">
                    Beheer alle dossiers, plan inspecties en certificeer.
                  </p>
                </div>
                <div
                  className={`mt-1 w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                    role === "support" ? "border-emerald-600 bg-emerald-600" : "border-slate-300"
                  }`}
                >
                  {role === "support" && (
                    <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  )}
                </div>
              </div>
            </button>
          </div>

          <div className="mt-8 flex items-center justify-between gap-4">
            <div className="text-sm text-slate-600">
              <span className="font-medium">Account:</span> {user?.email}
            </div>
            <Button onClick={submitRoleRequest} disabled={loading}>
              {loading ? "Bezig…" : "Aanvraag Indienen"}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Pending step
  if (step === "pending") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center px-6 py-12">
        <div className="mx-auto max-w-md w-full rounded-xl border border-slate-200 bg-white p-8 shadow-lg text-center">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-600 mb-4">
            <Clock className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Wacht op Goedkeuring</h1>
          <p className="mt-3 text-slate-600">
            Je aanvraag voor <strong className="font-semibold">{profile?.role}</strong> is ingediend. Een beheerder zal je account binnenkort activeren.
          </p>
          <div className="mt-6 flex flex-col gap-2">
            <Button className="bg-white text-slate-900 border border-slate-200 hover:bg-slate-50" onClick={() => window.location.reload()}>
              Status Controleren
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
      </div>
    );
  }

  // Done step
  if (step === "done") {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center px-6 py-12">
        <div className="mx-auto max-w-md w-full rounded-xl border border-slate-200 bg-white p-8 shadow-lg text-center">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-4">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Account Actief</h1>
          <p className="mt-3 text-slate-600">Je hebt nu volledige toegang tot het CRM-systeem.</p>
          <Button onClick={() => (window.location.href = "/crm")} className="mt-6 w-full">
            Naar CRM
          </Button>
        </div>
      </div>
    );
  }

  return null;
}
