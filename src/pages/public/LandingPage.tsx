import { Button } from "../../components/ui/Button";

export function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Background Gradient */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-gradient-to-br from-white via-slate-50 to-white" />
        <div
          className="absolute inset-0 opacity-[0.08]"
          style={{
            background:
              "radial-gradient(1200px 600px at 15% 15%, #115E59, transparent 55%), radial-gradient(900px 500px at 85% 25%, #B45309, transparent 55%), radial-gradient(1000px 700px at 50% 90%, #0F172A, transparent 60%)",
          }}
        />
      </div>

      {/* Top bar */}
      <header className="sticky top-0 z-50 border-b border-slate-100/50 bg-white/80 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-6 py-4">
          <nav className="flex items-center justify-between">
            <a href="/" className="group inline-flex items-center gap-2">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-700 text-white text-sm font-bold shadow-sm">
                EL
              </span>
              <span className="text-sm font-bold tracking-tight text-slate-900 group-hover:opacity-80">
                Energielabel Service
              </span>
            </a>

            <div className="hidden items-center gap-6 md:flex">
              <a className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors" href="/aanvraag">
                Aanvraag
              </a>
              <a className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors" href="/login">
                Inloggen
              </a>
            </div>

            <div className="flex items-center gap-2">
              <a
                href="/login"
                className="hidden rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-50 md:inline-flex transition-all"
              >
                Inloggen
              </a>
              <Button onClick={() => (window.location.href = "/aanvraag")}>
                Aanvraag starten
              </Button>
            </div>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <main className="mx-auto max-w-6xl px-6">
        <section className="grid items-center gap-12 pb-12 pt-16 md:grid-cols-12 md:pt-20">
          <div className="md:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900">
              <span className="h-2 w-2 rounded-full bg-emerald-600" />
              Slimme workflow: aanvraag → inspectie → label
            </div>

            <h1 className="mt-6 text-balance text-5xl font-bold tracking-tight text-slate-900 md:text-6xl leading-tight">
              Een strak energielabel, zonder gedoe.
            </h1>
            <p className="mt-6 text-pretty text-lg leading-relaxed text-slate-600 md:text-xl">
              Dien je aanvraag in, maak in één stap je account aan en volg alles. Ons team plant de inspectie, rondt de rapportage af en levert je energielabel met geldigheid van 10 jaar.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button onClick={() => (window.location.href = "/aanvraag")}>
                Aanvraag indienen
              </Button>
              <a
                href="/login"
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-900 hover:bg-slate-50 transition-all shadow-sm hover:shadow-md"
              >
                Inloggen
              </a>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="text-base font-bold text-slate-900">1–2 dagen</div>
                <div className="mt-2 text-sm text-slate-600">Planning na aanvraag</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="text-base font-bold text-slate-900">Duidelijke status</div>
                <div className="mt-2 text-sm text-slate-600">Altijd inzicht</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="text-base font-bold text-slate-900">10 jaar</div>
                <div className="mt-2 text-sm text-slate-600">Geldigheid label</div>
              </div>
            </div>
          </div>

          <div className="md:col-span-6">
            <div className="relative">
              <div className="absolute -inset-8 -z-10 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-orange-500/10 blur-3xl" />
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl hover:shadow-2xl transition-shadow">
                <img
                  src="/assets/energylabel-hero.png"
                  alt="Energielabel inspectie en certificering"
                  className="h-[380px] w-full object-cover md:h-[460px]"
                />
                <div className="grid gap-3 p-6 md:grid-cols-3">
                  {[
                    { title: "Aanvraag", desc: "Vul gegevens in" },
                    { title: "Inspectie", desc: "Afspraak plannen" },
                    { title: "Label", desc: "PDF + geldigheid" },
                  ].map((x) => (
                    <div key={x.title} className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                      <div className="text-sm font-bold text-slate-900">{x.title}</div>
                      <div className="mt-2 text-xs text-slate-600">{x.desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Steps */}
        <section className="pb-16 pt-8">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 md:p-12 shadow-lg">
            <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
              <div>
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900">
                  Zo werkt het
                </h2>
                <p className="mt-3 max-w-2xl text-lg text-slate-600">
                  Eén duidelijke flow, zonder losse mailtjes. Alles zit netjes in één dossier.
                </p>
              </div>
              <a href="/aanvraag" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-4">
                Start aanvraag →
              </a>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-7 hover:shadow-md transition-shadow">
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white font-bold text-sm">1</div>
                <div className="mt-4 text-xl font-bold text-slate-900">Aanvraag & account</div>
                <p className="mt-3 text-base text-slate-600 leading-relaxed">
                  Vul je gegevens in. Daarna kies je één wachtwoord en ben je klaar.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-7 hover:shadow-md transition-shadow">
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white font-bold text-sm">2</div>
                <div className="mt-4 text-xl font-bold text-slate-900">Inspectie & rapportage</div>
                <p className="mt-3 text-base text-slate-600 leading-relaxed">
                  We plannen de inspectie, voeren hem uit en ronden de rapportage af.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-7 hover:shadow-md transition-shadow">
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-700 text-white font-bold text-sm">3</div>
                <div className="mt-4 text-xl font-bold text-slate-900">Certificering</div>
                <p className="mt-3 text-base text-slate-600 leading-relaxed">
                  Je energielabel wordt gecertificeerd en is 10 jaar geldig. Documenten zijn direct te downloaden.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="pb-16 pt-12">
          <div className="flex flex-col gap-6 border-t border-slate-200 pt-8 md:flex-row md:items-center md:justify-between">
            <div className="text-sm font-medium text-slate-600">© {new Date().getFullYear()} Energielabel Service. Alle rechten voorbehouden.</div>
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <a href="/aanvraag" className="font-medium text-slate-600 hover:text-slate-900 transition-colors">
                Aanvraag
              </a>
              <a href="/login" className="font-medium text-slate-600 hover:text-slate-900 transition-colors">
                Inloggen
              </a>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
