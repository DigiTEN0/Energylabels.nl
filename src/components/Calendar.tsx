import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface CalendarEvent {
  id: string;
  title: string;
  date: Date;
  startTime?: string;
  endTime?: string;
  color?: string;
  dossierId?: number;
}

interface CalendarProps {
  events: CalendarEvent[];
  onPrevMonth?: () => void;
  onNextMonth?: () => void;
  currentDate?: Date;
}

export function Calendar({ events, currentDate = new Date() }: CalendarProps) {
  const [displayDate, setDisplayDate] = useState(new Date(currentDate));

  const monthStart = new Date(displayDate.getFullYear(), displayDate.getMonth(), 1);
  const monthEnd = new Date(displayDate.getFullYear(), displayDate.getMonth() + 1, 0);
  const startDate = new Date(monthStart);
  startDate.setDate(startDate.getDate() - startDate.getDay());

  const daysInMonth = [];
  let currentDay = new Date(startDate);

  while (currentDay <= monthEnd || currentDay.getDay() !== 0) {
    daysInMonth.push(new Date(currentDay));
    currentDay.setDate(currentDay.getDate() + 1);
  }

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    events.forEach((event) => {
      const dateStr = event.date.toISOString().split("T")[0];
      if (!map.has(dateStr)) map.set(dateStr, []);
      map.get(dateStr)!.push(event);
    });
    return map;
  }, [events]);

  const monthName = displayDate.toLocaleDateString("nl-NL", { month: "long", year: "numeric" });

  const colorClasses: Record<string, string> = {
    blue: "bg-blue-100 text-blue-900",
    emerald: "bg-emerald-100 text-emerald-900",
    orange: "bg-orange-100 text-orange-900",
    purple: "bg-purple-100 text-purple-900",
    slate: "bg-slate-100 text-slate-900",
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 p-6">
        <h2 className="text-lg font-bold text-slate-900 capitalize">{monthName}</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setDisplayDate(new Date(displayDate.getFullYear(), displayDate.getMonth() - 1))}
            className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => setDisplayDate(new Date(displayDate.getFullYear(), displayDate.getMonth() + 1))}
            className="rounded-lg border border-slate-200 p-2 hover:bg-slate-50"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="p-6">
        {/* Day headers */}
        <div className="grid grid-cols-7 gap-2 mb-2">
          {["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"].map((day) => (
            <div key={day} className="py-2 text-center text-sm font-semibold text-slate-600">
              {day}
            </div>
          ))}
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7 gap-2">
          {daysInMonth.map((date, i) => {
            const dateStr = date.toISOString().split("T")[0];
            const dayEvents = eventsByDate.get(dateStr) || [];
            const isCurrentMonth = date.getMonth() === displayDate.getMonth();
            const isToday = date.toDateString() === new Date().toDateString();

            return (
              <div
                key={i}
                className={`min-h-24 rounded-lg border p-2 transition ${
                  isCurrentMonth
                    ? isToday
                      ? "border-blue-300 bg-blue-50"
                      : "border-slate-200 bg-white"
                    : "border-slate-100 bg-slate-50"
                }`}
              >
                <div
                  className={`mb-2 inline-flex h-7 w-7 items-center justify-center rounded text-xs font-semibold ${
                    isToday
                      ? "bg-blue-500 text-white"
                      : isCurrentMonth
                        ? "text-slate-900"
                        : "text-slate-400"
                  }`}
                >
                  {date.getDate()}
                </div>

                <div className="space-y-1">
                  {dayEvents.slice(0, 2).map((event) => (
                    <a
                      key={event.id}
                      href={event.dossierId ? `/crm/dossiers/${event.dossierId}` : "#"}
                      className={`block truncate rounded px-2 py-1 text-xs font-medium ${
                        colorClasses[event.color || "slate"]
                      } hover:opacity-80 transition`}
                      title={event.title}
                    >
                      {event.title}
                    </a>
                  ))}
                  {dayEvents.length > 2 && (
                    <div className="text-xs text-slate-500 px-2 font-medium">
                      +{dayEvents.length - 2} meer
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
