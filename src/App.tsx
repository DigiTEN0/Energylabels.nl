import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { es } from "./api/edgesparkClient";
import { useAuthStore } from "./store/authStore";

import { ApplicationFinalizePage, ApplicationPage } from "./pages/public/ApplicationPage";
import { LandingPage } from "./pages/public/LandingPage";
import { LoginPage } from "./pages/auth/LoginPage";
import { AdminSetupPage } from "./pages/auth/AdminSetupPage";
import { StaffRequestPage } from "./pages/auth/StaffRequestPage";
import { CustomerDashboardPage } from "./pages/portal/CustomerDashboardPage";
import { PortalDossierPage } from "./pages/portal/PortalDossierPage";
import { AdminDashboardPage } from "./pages/admin/AdminDashboardPage";
import { SupportDashboardPage } from "./pages/crm/SupportDashboardPage";
import { CrmDossierPage } from "./pages/crm/CrmDossierPage";
import { CrmEmployeesPage } from "./pages/crm/CrmEmployeesPage";
import { InspectorDashboardPage } from "./pages/inspector/InspectorDashboardPage";
import { CalendarPage } from "./pages/calendar/CalendarPage";
import { CrmDossierPage as CrmDossierPageNl } from "./pages/crm/CrmDossierPage";

function AppBootstrap({ children }: { children: React.ReactNode }) {
  const { setUser, setProfile, isChecking, setChecking } = useAuthStore();

  useEffect(() => {
    let cancelled = false;

    async function syncSessionAndProfile() {
      setChecking(true);

      try {
        const session = await es.auth.getSession();
        if (cancelled) return;

        if (session.data?.user) {
          setUser({
            id: session.data.user.id,
            email: session.data.user.email,
            name: session.data.user.name,
          });

          // Always fetch profile (fixes "Profiel laden…" loop after redirect)
          try {
            const res = await es.api.fetch("/api/me");
            if (res.ok) {
              const json = await res.json();
              setProfile(json.profile);
            } else {
              // If /api/me fails but we have a session, maybe the profile is missing?
              // Or the session is actually invalid.
              if (res.status === 401) {
                await es.auth.signOut();
                setUser(null);
              }
              setProfile(null);
            }
          } catch (err) {
            console.error("Profile fetch error", err);
            setProfile(null);
          }
        } else {
          setUser(null);
          setProfile(null);
        }
      } catch {
        setUser(null);
        setProfile(null);
      } finally {
        if (!cancelled) setChecking(false);
      }
    }

    syncSessionAndProfile();

    // Keep store in sync if auth changes in another tab / after login UI finishes
    const unsubscribe = es.auth.onAuthStateChange(() => {
      syncSessionAndProfile();
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [setChecking, setProfile, setUser]);

  if (isChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-black/70">
        Laden…
      </div>
    );
  }

  return <>{children}</>;
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore();
  const loc = useLocation();

  if (!user) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(loc.pathname)}`} replace />;
  }

  return <>{children}</>;
}

function RequireRole({ roles, children }: { roles: string[]; children: React.ReactNode }) {
  const { profile } = useAuthStore();

  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div className="rounded-2xl border border-black/10 bg-white p-6 text-sm text-black/70">
          We kunnen je profiel nu niet laden. Vernieuw de pagina, of log uit en log opnieuw in.
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              className="rounded-xl border border-black/15 bg-white px-4 py-2 text-sm font-medium text-black hover:bg-black/5"
              onClick={() => window.location.reload()}
            >
              Pagina vernieuwen
            </button>
            <Button
              className="bg-white"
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

  if (!roles.includes(profile.role)) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div className="rounded-2xl border border-black/10 bg-white p-6 text-sm text-black/70">
          Je hebt geen toegang tot dit onderdeel.
          {profile.role === "customer" && (
            <div className="mt-4">
              Ben je een medewerker? <a className="font-medium text-black underline underline-offset-4" href="/staff/request">Vraag hier toegang aan</a>.
            </div>
          )}
        </div>
      </div>
    );
  }

  if ((profile.role === "inspector" || profile.role === "support") && profile.employeeStatus !== "active") {
    return (
      <div className="mx-auto max-w-3xl px-6 py-10">
        <div className="rounded-2xl border border-black/10 bg-white p-6 text-sm text-black/70">
          <div className="font-medium text-black text-base">Wacht op goedkeuring</div>
          <p className="mt-2">Je medewerkersaccount ({profile.email}) is aangemaakt en wacht op goedkeuring door een beheerder.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={() => window.location.reload()}>Status controleren</Button>
            <Button
              className="bg-white"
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

  return <>{children}</>;
}

function Home() {
  return <LandingPage />;
}

export default function App() {
  const redirect = new URLSearchParams(window.location.search).get("redirect") || "/";

  return (
    <BrowserRouter>
      <AppBootstrap>
        <Routes>
          <Route path="/" element={<LandingPage />} />

          <Route path="/aanvraag" element={<ApplicationPage />} />
          <Route path="/aanvraag/afgerond" element={<ApplicationFinalizePage />} />

          <Route path="/login" element={<LoginPage redirectTo={redirect} />} />
          <Route path="/admin/setup" element={<AdminSetupPage />} />
          <Route path="/staff/request" element={<StaffRequestPage />} />

          {/* Customer Dashboard */}
          <Route
            path="/portal"
            element={
              <RequireAuth>
                <RequireRole roles={["customer"]}>
                  <CustomerDashboardPage />
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/portal/dossiers/:id"
            element={
              <RequireAuth>
                <RequireRole roles={["customer"]}>
                  <PortalDossierPage />
                </RequireRole>
              </RequireAuth>
            }
          />

          {/* Admin Dashboard */}
          <Route
            path="/admin"
            element={
              <RequireAuth>
                <RequireRole roles={["admin"]}>
                  <AdminDashboardPage />
                </RequireRole>
              </RequireAuth>
            }
          />

          {/* Support/Backoffice & Admin Dashboard */}
          <Route
            path="/crm"
            element={
              <RequireAuth>
                <RequireRole roles={["admin", "support"]}>
                  <SupportDashboardPage />
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/crm/employees"
            element={
              <RequireAuth>
                <RequireRole roles={["admin"]}>
                  <CrmEmployeesPage />
                </RequireRole>
              </RequireAuth>
            }
          />
          <Route
            path="/crm/dossiers/:id"
            element={
              <RequireAuth>
                <RequireRole roles={["admin", "support", "inspector"]}>
                  <CrmDossierPageNl />
                </RequireRole>
              </RequireAuth>
            }
          />

          {/* Inspector Dashboard */}
          <Route
            path="/inspecties"
            element={
              <RequireAuth>
                <RequireRole roles={["inspector"]}>
                  <InspectorDashboardPage />
                </RequireRole>
              </RequireAuth>
            }
          />

          {/* Calendar Page */}
          <Route
            path="/calendar"
            element={
              <RequireAuth>
                <RequireRole roles={["inspector", "support", "admin"]}>
                  <CalendarPage />
                </RequireRole>
              </RequireAuth>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppBootstrap>
    </BrowserRouter>
  );
}
