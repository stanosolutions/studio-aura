import type { Booking } from "./types";
import { getService } from "./services";

export const SLOT_STEP = 30; // minutes
export const BOOKING_HORIZON_DAYS = 60;

/** Opening hours per weekday (0 = Sunday). null = closed. Minutes from midnight. */
const OPENING_HOURS: Record<number, { open: number; close: number } | null> = {
  0: null,
  1: { open: 9 * 60, close: 18 * 60 },
  2: { open: 9 * 60, close: 18 * 60 },
  3: { open: 9 * 60, close: 18 * 60 },
  4: { open: 9 * 60, close: 19 * 60 },
  5: { open: 9 * 60, close: 18 * 60 },
  6: { open: 9 * 60, close: 14 * 60 },
};

export const OPENING_HOURS_LABELS = [
  { days: "Pondelok – Streda", hours: "9:00 – 18:00" },
  { days: "Štvrtok", hours: "9:00 – 19:00" },
  { days: "Piatok", hours: "9:00 – 18:00" },
  { days: "Sobota", hours: "9:00 – 14:00" },
  { days: "Nedeľa", hours: "Zatvorené" },
];

/* ---------- date helpers (always local time) ---------- */

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function diffDays(a: string, b: string): number {
  return Math.round((parseISODate(a).getTime() - parseISODate(b).getTime()) / 86_400_000);
}

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function minutesToTime(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

export function formatDateLong(iso: string): string {
  return parseISODate(iso).toLocaleDateString("sk-SK", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatDateShort(iso: string): string {
  return parseISODate(iso).toLocaleDateString("sk-SK", {
    day: "numeric",
    month: "numeric",
    year: "numeric",
  });
}

export function formatTimeLabel(time: string): string {
  const [h, m] = time.split(":");
  return `${Number(h)}:${m}`;
}

/* ---------- availability ---------- */

export function getOpeningHours(iso: string) {
  return OPENING_HOURS[parseISODate(iso).getDay()];
}

export function isOpenDay(iso: string): boolean {
  return getOpeningHours(iso) !== null;
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number) {
  return aStart < bEnd && bStart < aEnd;
}

export interface Slot {
  time: string;
  available: boolean;
}

/**
 * All start times for a service on a given day. A slot is unavailable when it
 * overlaps an active (non-cancelled) booking or lies in the past.
 */
export function getSlots(
  date: string,
  duration: number,
  bookings: Booking[],
  now: Date,
  ignoreBookingId?: string,
): Slot[] {
  const hours = getOpeningHours(date);
  if (!hours) return [];

  const today = toISODate(now);
  if (date < today) return [];
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const busy = bookings
    .filter((b) => b.date === date && b.status !== "cancelled" && b.id !== ignoreBookingId)
    .map((b) => {
      const start = timeToMinutes(b.time);
      return { start, end: start + getService(b.serviceId).duration };
    });

  const slots: Slot[] = [];
  for (let start = hours.open; start + duration <= hours.close; start += SLOT_STEP) {
    const end = start + duration;
    const inPast = date === today && start <= nowMinutes;
    const taken = busy.some((b) => overlaps(start, end, b.start, b.end));
    slots.push({ time: minutesToTime(start), available: !inPast && !taken });
  }
  return slots;
}

/** True when `booking` overlaps another active booking on the same day. */
export function hasConflict(booking: Booking, bookings: Booking[]): boolean {
  const start = timeToMinutes(booking.time);
  const end = start + getService(booking.serviceId).duration;
  return bookings.some((b) => {
    if (b.id === booking.id || b.date !== booking.date || b.status === "cancelled") return false;
    const s = timeToMinutes(b.time);
    return overlaps(start, end, s, s + getService(b.serviceId).duration);
  });
}

export function isSlotAvailable(
  date: string,
  time: string,
  duration: number,
  bookings: Booking[],
  now: Date,
): boolean {
  return getSlots(date, duration, bookings, now).some((s) => s.time === time && s.available);
}
