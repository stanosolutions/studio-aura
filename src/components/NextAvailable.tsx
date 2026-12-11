"use client";

import { Clock } from "lucide-react";
import { addDays, formatTimeLabel, getSlots, isOpenDay, toISODate, parseISODate } from "@/lib/schedule";
import { useBookings, useNow } from "@/lib/store";

/** Small floating card in the hero showing the next free 30-min slot. */
export function NextAvailable() {
  const bookings = useBookings();
  const now = useNow();

  let label: string | null = null;
  if (bookings && now) {
    const nowDate = new Date(now);
    const today = toISODate(nowDate);
    for (let i = 0; i < 14 && !label; i++) {
      const d = addDays(today, i);
      if (!isOpenDay(d)) continue;
      const slot = getSlots(d, 30, bookings, nowDate).find((s) => s.available);
      if (slot) {
        const dayLabel =
          i === 0
            ? "Dnes"
            : i === 1
              ? "Zajtra"
              : parseISODate(d).toLocaleDateString("sk-SK", { weekday: "long", day: "numeric", month: "numeric" });
        label = `${dayLabel}, ${formatTimeLabel(slot.time)}`;
      }
    }
  }

  return (
    <div className="flex items-center gap-3">
      <span className="grid size-10 place-items-center rounded-full bg-sage-100 text-sage-800">
        <Clock className="size-5" aria-hidden="true" />
      </span>
      <div>
        <p className="text-xs font-medium text-ink-400">Najbližší voľný termín</p>
        <p className="min-h-6 font-semibold text-ink-900 first-letter:uppercase">
          {label ?? <span className="inline-block h-4 w-28 animate-pulse rounded bg-cream-200 align-middle" />}
        </p>
      </div>
    </div>
  );
}
