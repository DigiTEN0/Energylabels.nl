import { useEffect, useState } from "react";
import { es } from "../../api/edgesparkClient";
import { Button } from "../../components/ui/Button";
import { BarChart, Users, FileText, CheckCircle, Clock } from "lucide-react";

type KPI = {
  label: string;
  value: number;
  icon: React.ReactNode;
  trend?: string;
};

type DossierStats = {
  totalRequests: number;
  plannedInspections: number;
  performedInspections: number;
  completedDossiers: number;
  pendingApprovals: number;
};

type UserStats = {
  totalStaff: number;
  activeStaff: number;
  pendingApprovals: number;
  totalCustomers: number;
};

export function AdminDashboardPage() {
  const [dossierStats, setDossierStats] = useState<DossierStats | null>(null);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const dRes = await es.api.fetch("/api/admin/stats");
        const uRes = await es.api.fetch("/api/admin/users");
        
        if (dRes.ok) {
          const data = await dRes.json();
          setDossierStats(data.totals);
        }
        
        if (uRes.ok) {
          const data = await uRes.json();
          setUserStats(data);
        }
      } catch (err) {
        console.error("Failed to fetch stats:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const kpis: KPI[] = dossierStats ? [
    {
      label: "Totaal aanvragen",
      value: dossierStats.totalRequests,
      icon: <FileText className="w-5 h-5" />,
    },
    {
      label: "Geplande inspecties",
      value: dossierStats.plannedInspections,
      icon: <Clock className="w-5 h-5" />,
    },
    {
      label: "Uitgevoerde inspecties",
      value: dossierStats.performedInspections,
      icon: <CheckCircle className="w-5 h-5" />,
    },
    {
      label: "Afgeronde dossiers",
      value: dossierStats.completedDossiers,
      icon: <CheckCircle className="w-5 h-5 text-emerald-600" />,
    },
  ] : [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
            <p className="mt-1 text-sm text-slate-600">Overzicht van alle operaties</p>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="/admin/employees"
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Medewerkers
            </a>
            <Button
              className="bg-white text-slate-900 border border-slate-200 hover:bg-slate-50"
              onClick={async () => {
                await es.auth.signOut();
                window.location.href = "/";
              }}
            >
              Uitloggen
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-6 py-8">
        {/* KPIs Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-600">{kpi.label}</p>
                  <p className="mt-3 text-3xl font-bold text-slate-900">{kpi.value}</p>
                  {kpi.trend && <p className="mt-2 text-xs text-emerald-600">{kpi.trend}</p>}
                </div>
                <div className="rounded-lg bg-slate-100 p-3 text-slate-600">{kpi.icon}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Staff Overview */}
        {userStats && (
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center gap-2">
              <Users className="w-5 h-5 text-slate-600" />
              <h2 className="text-lg font-bold text-slate-900">Team Overzicht</h2>
            </div>
            
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-4">
                <p className="text-sm text-slate-600">Totaal personeel</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{userStats.totalStaff}</p>
              </div>
              <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-4">
                <p className="text-sm text-emerald-700">Actief personeel</p>
                <p className="mt-2 text-2xl font-bold text-emerald-900">{userStats.activeStaff}</p>
              </div>
              <div className="rounded-lg border border-amber-100 bg-amber-50 p-4">
                <p className="text-sm text-amber-700">Wacht op goedkeuring</p>
                <p className="mt-2 text-2xl font-bold text-amber-900">{userStats.pendingApprovals}</p>
              </div>
              <div className="rounded-lg border border-blue-100 bg-blue-50 p-4">
                <p className="text-sm text-blue-700">Totaal klanten</p>
                <p className="mt-2 text-2xl font-bold text-blue-900">{userStats.totalCustomers}</p>
              </div>
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-slate-900">Snelle koppelingen</h2>
          <div className="flex flex-wrap gap-3">
            <a
              href="/crm"
              className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Dossier Management
            </a>
            <a
              href="/crm/employees"
              className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Medewerkers
            </a>
            <a
              href="/calendar"
              className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
            >
              Werkkalender
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
