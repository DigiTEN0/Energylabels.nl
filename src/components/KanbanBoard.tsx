import { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import clsx from "clsx";

export type DossierCard = {
  id: number;
  title: string;
  subtitle: string;
  status: string;
  href: string;
  badge?: string;
};

export type KanbanColumn = {
  id: string;
  title: string;
  description?: string;
  count: number;
  cards: DossierCard[];
  color?: string;
};

interface KanbanBoardProps {
  columns: KanbanColumn[];
  onCardClick?: (card: DossierCard) => void;
}

const colorMap: Record<string, { headerBg: string; headerText: string; headerBorder: string; countBg: string; countText: string }> = {
  slate: {
    headerBg: "bg-gradient-to-br from-slate-600 to-slate-700",
    headerText: "text-white",
    headerBorder: "border-slate-700",
    countBg: "bg-slate-500",
    countText: "text-white"
  },
  blue: {
    headerBg: "bg-gradient-to-br from-blue-600 to-blue-700",
    headerText: "text-white",
    headerBorder: "border-blue-700",
    countBg: "bg-blue-500",
    countText: "text-white"
  },
  amber: {
    headerBg: "bg-gradient-to-br from-amber-600 to-amber-700",
    headerText: "text-white",
    headerBorder: "border-amber-700",
    countBg: "bg-amber-500",
    countText: "text-white"
  },
  orange: {
    headerBg: "bg-gradient-to-br from-orange-600 to-orange-700",
    headerText: "text-white",
    headerBorder: "border-orange-700",
    countBg: "bg-orange-500",
    countText: "text-white"
  },
  emerald: {
    headerBg: "bg-gradient-to-br from-emerald-600 to-emerald-700",
    headerText: "text-white",
    headerBorder: "border-emerald-700",
    countBg: "bg-emerald-500",
    countText: "text-white"
  },
  purple: {
    headerBg: "bg-gradient-to-br from-purple-600 to-purple-700",
    headerText: "text-white",
    headerBorder: "border-purple-700",
    countBg: "bg-purple-500",
    countText: "text-white"
  },
};

export function KanbanBoard({ columns, onCardClick }: KanbanBoardProps) {
  return (
    <div className="overflow-x-auto pb-4">
      <div className="flex gap-5 min-w-min">
        {columns.map((column) => {
          const colors = colorMap[column.color || "slate"];
          return (
            <div key={column.id} className="w-96 flex-shrink-0 flex flex-col rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm hover:shadow-md transition-shadow">
              {/* Column Header */}
              <div className={clsx(colors.headerBg, "p-5 border-b", colors.headerBorder)}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className={clsx("font-bold text-lg", colors.headerText)}>{column.title}</h3>
                    {column.description && (
                      <p className={clsx("mt-1 text-xs opacity-90", colors.headerText)}>{column.description}</p>
                    )}
                  </div>
                  <span className={clsx("rounded-full px-3 py-1.5 text-sm font-bold flex-shrink-0 min-w-10 text-center", colors.countBg, colors.countText)}>
                    {column.count}
                  </span>
                </div>
              </div>

              {/* Column Content */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-96">
                {column.cards.length === 0 ? (
                  <div className="flex h-full items-center justify-center">
                    <p className="text-sm text-slate-500 text-center py-8">Geen dossiers</p>
                  </div>
                ) : (
                  column.cards.map((card) => (
                    <a
                      key={card.id}
                      href={card.href}
                      onClick={(e) => {
                        if (onCardClick) {
                          e.preventDefault();
                          onCardClick(card);
                        }
                      }}
                      className="group flex flex-col rounded-lg border border-slate-200 bg-white p-4 transition-all hover:border-slate-300 hover:shadow-lg hover:scale-105 cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <h4 className="font-bold text-slate-900 truncate text-sm">{card.title}</h4>
                        <ChevronRight className="w-4 h-4 text-slate-400 flex-shrink-0 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                      </div>
                      <p className="text-xs text-slate-600 line-clamp-2 mb-3 flex-1">{card.subtitle}</p>
                      {card.badge && (
                        <div className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700 self-start">
                          {card.badge}
                        </div>
                      )}
                    </a>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
