import { useEffect, useRef, useState } from "react";
import { es } from "../../api/edgesparkClient";
import { useAuthStore } from "../../store/authStore";

export function LoginPage({ redirectTo = "/" }: { redirectTo?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const renderedRef = useRef(false);
  const [ready, setReady] = useState(false);
  const { user, setUser, setProfile } = useAuthStore();

  useEffect(() => {
    es.auth.getSession().then(async (session) => {
      if (session.data?.user) {
        // Smart redirect based on role
        try {
          const res = await es.api.fetch("/api/me");
          if (res.ok) {
            const json = await res.json();
            const p = json.profile;
            if (p.role === "admin") {
              window.location.href = "/admin";
            } else if (p.role === "support") {
              window.location.href = "/crm";
            } else if (p.role === "inspector") {
              window.location.href = "/inspecties";
            } else {
              window.location.href = "/portal";
            }
            return;
          } else if (res.status === 401) {
            // Session invalid, clear it
            await es.auth.signOut();
            localStorage.removeItem("energylabel-auth");
            window.location.reload();
            return;
          }
        } catch (err) {
          console.error("Redirect check failed", err);
        }
        // Fallback if profile fetch fails or other error
        window.location.href = "/";
        return;
      }
      setReady(true);
    });
  }, []);

  useEffect(() => {
    if (!ready || renderedRef.current || !containerRef.current || user) return;
    renderedRef.current = true;

    es.auth.renderAuthUI(containerRef.current, {
      redirectTo,
      labels: {
        signIn: {
          title: "Inloggen",
          subtitle: "Log in om verder te gaan",
          emailPlaceholder: "E-mail",
          passwordPlaceholder: "Wachtwoord",
          loginButton: "Inloggen",
          forgotPassword: "Wachtwoord vergeten?",
          signUpPrompt: "Nog geen account?",
          toggleToSignUp: "Account aanmaken",
        },
        signUp: {
          title: "Account aanmaken",
          subtitle: "Maak een account aan om je aanvraag te volgen",
          namePlaceholder: "Naam",
          emailPlaceholder: "E-mail",
          passwordPlaceholder: "Wachtwoord",
          signUpButton: "Account aanmaken",
          toggleToSignIn: "Ik heb al een account",
        },
      },
      onLogin: async (user) => {
        setUser({ id: user.id, email: user.email, name: user.name });
        setProfile(null);
      },
    });
  }, [ready, redirectTo, setProfile, setUser, user]);

  if (!ready) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-sm text-black/70">
        Laden…
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-6">
      <div className="w-full max-w-[420px]">
        <div ref={containerRef} />
        <div className="mt-4 text-center text-xs text-black/60 space-y-2">
          <div>
            Medewerker? <a className="underline underline-offset-4" href="/staff/request">Toegang aanvragen</a>
          </div>
        </div>
      </div>
    </div>
  );
}
