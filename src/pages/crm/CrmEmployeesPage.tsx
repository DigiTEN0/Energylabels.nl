import { useEffect, useState } from "react";
import { es } from "../../api/edgesparkClient";
import { Button } from "../../components/ui/Button";

type Profile = {
  userId: string;
  email: string;
  role: string;
  employeeStatus: string;
  updatedAt: number;
};

export function CrmEmployeesPage() {
  const [pending, setPending] = useState<Profile[]>([]);
  const [active, setActive] = useState<Profile[]>([]);

  async function load() {
    const p = await es.api.fetch("/api/admin/employees?status=pending");
    const a = await es.api.fetch("/api/admin/employees?status=active");
    if (p.ok) setPending((await p.json()).data);
    if (a.ok) setActive((await a.json()).data);
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-black">Medewerkers</h1>
          <p className="mt-1 text-sm text-black/70">Keur medewerkers goed en beheer toegang.</p>
          <div className="mt-2 text-xs text-black/50">
            Nieuwe medewerker? Laat ze registreren via <span className="font-mono bg-black/5 px-1 rounded">/staff/request</span>
          </div>
        </div>
        <a className="text-sm underline" href="/crm">
          Terug
        </a>
      </div>

      <div className="mt-8 grid gap-6">
        <section>
          <h2 className="text-sm font-medium text-black">Wacht op goedkeuring</h2>
          <div className="mt-3 grid gap-3">
            {pending.length === 0 ? (
              <div className="rounded-2xl border border-black/10 bg-white p-6 text-sm text-black/70">
                Geen openstaande aanvragen.
              </div>
            ) : (
              pending.map((p) => (
                <div key={p.userId} className="rounded-2xl border border-black/10 bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="font-medium text-black">{p.email}</div>
                      <div className="text-sm text-black/70">Rol: {p.role}</div>
                    </div>
                    <Button
                      onClick={async () => {
                        await es.api.fetch(`/api/admin/employees/${p.userId}/approve`, { method: "POST" });
                        await load();
                      }}
                    >
                      Goedkeuren
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section>
          <h2 className="text-sm font-medium text-black">Actief</h2>
          <div className="mt-3 grid gap-3">
            {active.length === 0 ? (
              <div className="rounded-2xl border border-black/10 bg-white p-6 text-sm text-black/70">Geen medewerkers.</div>
            ) : (
              active.map((p) => (
                <div key={p.userId} className="rounded-2xl border border-black/10 bg-white p-5">
                  <div className="font-medium text-black">{p.email}</div>
                  <div className="text-sm text-black/70">Rol: {p.role}</div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
