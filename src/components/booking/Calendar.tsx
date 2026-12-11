"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, parseISODate, toISODate } from "@/lib/schedule";

const WEEKDAYS = ["Po", "Ut", "St", "Št", "Pi", "So", "Ne"];

export type DayState = "available" | "full" | "closed" | "disabled";

interface CalendarProps {
  today: string;
  maxDate: string;
  selected: string | null;
  onSelect: (iso: string) => void;
  getDayState: (iso: string) => DayState;
}

export function Calendar({ today, maxDate, selected, onSelect, getDayState }: CalendarProps) {
  const start = parseISODate(today);
  const [view, setView] = useState({ year: start.getFullYear(), month: start.getMonth() });

  const first = new Date(view.year, view.month, 1);
  const offset = (first.getDay() + 6) % 7; // Monday first
  const daysInMonth = new Date(view.year, view.month + 1, 0).getDate();
  const firstIso = toISODate(first);

  const minMonth = start.getFullYear() * 12 + start.getMonth();
  const max = parseISODate(maxDate);
  const maxMonth = max.getFullYear() * 12 + max.getMonth();
  const current = view.year * 12 + view.month;

  const go = (delta: number) => {
    const n = current + delta;
    setView({ year: Math.floor(n / 12), month: n % 12 });
  };

  const monthLabel = first.toLocaleDateString("sk-SK", { month: "long", year: "numeric" });

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="font-display text-lg font-medium capitalize text-ink-900" aria-live="polite">
          {monthLabel}
        </p>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => go(-1)}
            disabled={current <= minMonth}
            className="grid size-9 place-items-center rounded-full border border-cream-200 text-ink-700 transition-colors hover:bg-cream-100 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
            aria-label="Predchádzajúci mesiac"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => go(1)}
            disabled={current >= maxMonth}
            className="grid size-9 place-items-center rounded-full border border-cream-200 text-ink-700 transition-colors hover:bg-cream-100 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent"
            aria-label="Nasledujúci mesiac"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((d) => (
          <div key={d} className="pb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-400" aria-hidden="true">
            {d}
          </div>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <div key={`e${i}`} aria-hidden="true" />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const iso = addDays(firstIso, i);
          const state = getDayState(iso);
          const isSelected = iso === selected;
          const isToday = iso === today;
          const selectable = state === "available";

          let cls = "text-ink-300 cursor-not-allowed";
          if (isSelected) cls = "bg-ink-900 text-cream-50 shadow-soft";
          else if (selectable) cls = "text-ink-900 hover:bg-sage-50 hover:text-sage-800";
          else if (state === "full") cls = "text-ink-400 line-through decoration-ink-300 cursor-not-allowed";

          const stateLabel =
            state === "closed" ? "zatvorené" : state === "full" ? "obsadené" : state === "disabled" ? "nedostupné" : "voľné termíny";

          return (
            <button
              key={iso}
              type="button"
              disabled={!selectable}
              onClick={() => onSelect(iso)}
              aria-pressed={isSelected}
              aria-label={`${parseISODate(iso).toLocaleDateString("sk-SK", { weekday: "long", day: "numeric", month: "long" })}, ${stateLabel}`}
              className={`relative flex aspect-square items-center justify-center rounded-xl text-sm font-medium transition-all sm:aspect-[1.15] ${cls}`}
            >
              {i + 1}
              {isToday && !isSelected && (
                <span className="absolute bottom-1.5 left-1/2 h-0.5 w-3 -translate-x-1/2 rounded-full bg-ink-900/60" />
              )}
              {selectable && !isSelected && !isToday && (
                <span className="absolute bottom-1.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-sage-500" />
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-ink-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-sage-500" /> Voľné termíny
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="text-ink-400 line-through">12</span> Obsadené
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="text-ink-300">12</span> Zatvorené / nedostupné
        </span>
      </div>
    </div>
  );
}
