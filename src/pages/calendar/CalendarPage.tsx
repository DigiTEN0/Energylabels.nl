import { useEffect, useState } from "react";
import { es } from "../../api/edgesparkClient";
import { Button } from "../../components/ui/Button";
import { Calendar, type CalendarEvent } from "../../components/Calendar";
import { ArrowLeft } from "lucide-react";

type Inspection = {
  id: number;
  dossierId: number;
  scheduledAt: number | null;
  address: string;
};

export function CalendarPage() {
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await es.api.fetch("/api/inspections/my");
        if (res.ok) {
          const json = await res.json();
          setInspections(json.data);
        }
      } catch (err) {
        console.error("Failed to fetch inspections:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const calendarEvents: CalendarEvent[] = inspections
    .filter((i) => i.scheduledAt)
    .map((i) => ({
      id: `inspection-${i.id}`,
      title: `Inspectie #${i.dossierId}`,
      date: new Date(i.scheduledAt! * 1000),
      color: "blue",
      dossierId: i.dossierId,
    }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-4">
            <a
              href="/inspecties"
              className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50 transition"
            >
              <ArrowLeft className="w-5 h-5 text-slate-600" />
            </a>
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Werkkalender</h1>
              <p className="mt-1 text-sm text-slate-600">Uw geplande inspecties</p>
            </div>
          </div>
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
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-6 py-8">
        {loading ? (
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-slate-200 animate-pulse mb-4" />
              <p className="text-slate-600">Kalender laden…</p>
            </div>
          </div>
        ) : (
          <>
            {/* Calendar */}
            <Calendar events={calendarEvents} currentDate={new Date()} />

            {/* Upcoming Events List */}
            {calendarEvents.length > 0 && (
              <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="text-lg font-bold text-slate-900 mb-4">Aankomende Inspecties</h2>
                <div className="space-y-3">
                  {[...calendarEvents]
                    .sort((a, b) => a.date.getTime() - b.date.getTime())
                    .map((event) => (
                      <a
                        key={event.id}
                        href={`/crm/dossiers/${event.dossierId}`}
                        className="rounded-lg border border-slate-200 bg-slate-50 p-4 transition hover:border-slate-300 hover:shadow-md"
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <h3 className="font-semibold text-slate-900">{event.title}</h3>
                            <p className="mt-1 text-sm text-slate-600">
                              {event.date.toLocaleDateString("nl-NL", {
                                weekday: "long",
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              })}
                            </p>
                          </div>
                          <div className="text-sm text-blue-600 font-medium">Bekijk dossier →</div>
                        </div>
                      </a>
                    ))}
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
