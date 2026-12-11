"use client";

import { useSyncExternalStore } from "react";
import type { Booking, BookingStatus, NewBookingInput, ServiceId } from "./types";
import { getService } from "./services";
import { addDays, hasConflict, isOpenDay, isSlotAvailable, toISODate } from "./schedule";

const STORAGE_KEY = "studio-aura:bookings:v1";

/* ------------------------------------------------------------------ */
/* Bookings store (localStorage + useSyncExternalStore)                */
/* ------------------------------------------------------------------ */

let cache: Booking[] | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function isBooking(x: unknown): x is Booking {
  if (!x || typeof x !== "object") return false;
  const b = x as Record<string, unknown>;
  return (
    typeof b.id === "string" &&
    typeof b.serviceId === "string" &&
    typeof b.date === "string" &&
    typeof b.time === "string" &&
    typeof b.name === "string" &&
    typeof b.status === "string"
  );
}

function readStorage(): Booking[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter(isBooking);
    }
  } catch {
    /* corrupted storage – fall through to seed */
  }
  const seeded = createSeedBookings(new Date());
  writeStorage(seeded);
  return seeded;
}

function writeStorage(bookings: Booking[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch {
    /* storage full / disabled – keep in memory only */
  }
}

function commit(next: Booking[]) {
  cache = next;
  writeStorage(next);
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY || e.key === null) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): Booking[] {
  if (cache === null) cache = readStorage();
  return cache;
}

function getServerSnapshot(): Booking[] | null {
  return null;
}

/** Returns `null` during SSR / before hydration, then the bookings list. */
export function useBookings(): Booking[] | null {
  return useSyncExternalStore<Booking[] | null>(subscribe, getSnapshot, getServerSnapshot);
}

/* ------------------------------------------------------------------ */
/* Clock store – current time, client only, ticks every 30 s           */
/* ------------------------------------------------------------------ */

let nowCache = 0;
const clockListeners = new Set<() => void>();
let clockTimer: ReturnType<typeof setInterval> | null = null;

function subscribeClock(listener: () => void) {
  clockListeners.add(listener);
  if (!clockTimer) {
    clockTimer = setInterval(() => {
      nowCache = Date.now();
      clockListeners.forEach((l) => l());
    }, 30_000);
  }
  return () => {
    clockListeners.delete(listener);
    if (clockListeners.size === 0 && clockTimer) {
      clearInterval(clockTimer);
      clockTimer = null;
    }
  };
}

/** Current timestamp on the client; `0` during SSR. */
export function useNow(): number {
  return useSyncExternalStore(
    subscribeClock,
    () => {
      if (!nowCache) nowCache = Date.now();
      return nowCache;
    },
    () => 0,
  );
}

/* ------------------------------------------------------------------ */
/* Actions                                                              */
/* ------------------------------------------------------------------ */

function generateId(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let id = "SA-";
  for (let i = 0; i < 6; i++) id += alphabet[Math.floor(Math.random() * alphabet.length)];
  return id;
}

export type CreateResult =
  | { ok: true; booking: Booking }
  | { ok: false; error: string };

export function createBooking(input: NewBookingInput): CreateResult {
  // Always re-read storage so a booking made in another tab is respected.
  cache = readStorage();
  const service = getService(input.serviceId);

  if (!isSlotAvailable(input.date, input.time, service.duration, cache, new Date())) {
    emit();
    return {
      ok: false,
      error: "Tento termín už medzitým niekto obsadil. Vyberte si prosím iný čas.",
    };
  }

  let id = generateId();
  while (cache.some((b) => b.id === id)) id = generateId();

  const booking: Booking = {
    id,
    serviceId: service.id,
    price: service.price,
    date: input.date,
    time: input.time,
    name: input.name.trim().replace(/\s+/g, " "),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    note: input.note?.trim() || undefined,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  commit([...cache, booking]);
  return { ok: true, booking };
}

export function setBookingStatus(
  id: string,
  status: BookingStatus,
): { ok: true } | { ok: false; error: string } {
  const current = readStorage();
  const booking = current.find((b) => b.id === id);
  if (!booking) return { ok: false, error: "Rezervácia už neexistuje." };
  // Re-activating a cancelled booking must not create a double booking.
  if (booking.status === "cancelled" && status !== "cancelled" && hasConflict(booking, current)) {
    return { ok: false, error: "Termín je už obsadený inou rezerváciou – nedá sa obnoviť." };
  }
  commit(current.map((b) => (b.id === id ? { ...b, status } : b)));
  return { ok: true };
}

export function deleteBooking(id: string) {
  commit(readStorage().filter((b) => b.id !== id));
}

export function resetDemoData() {
  commit(createSeedBookings(new Date()));
}

/* ------------------------------------------------------------------ */
/* Demo data – fictional people, relative to today                      */
/* ------------------------------------------------------------------ */

interface Seed {
  day: number; // n-th opening day relative to today (0 = today or next open day)
  time: string;
  serviceId: ServiceId;
  name: string;
  status: BookingStatus;
  note?: string;
}

const SEEDS: Seed[] = [
  { day: -4, time: "10:00", serviceId: "farbenie", name: "Lucia Demová", status: "confirmed" },
  { day: -3, time: "09:00", serviceId: "pansky-strih", name: "Tomáš Ukážka", status: "confirmed" },
  { day: -3, time: "14:00", serviceId: "styling", name: "Ema Fiktívna", status: "cancelled" },
  { day: -2, time: "11:00", serviceId: "damsky-strih", name: "Zuzana Vzorová", status: "confirmed" },
  { day: -1, time: "15:30", serviceId: "pansky-strih", name: "Martin Testovací", status: "confirmed" },
  { day: 0, time: "09:30", serviceId: "damsky-strih", name: "Katarína Príkladná", status: "confirmed" },
  { day: 0, time: "11:00", serviceId: "farbenie", name: "Simona Demová", status: "confirmed", note: "Prosím odtieň o niečo tmavší." },
  { day: 0, time: "13:30", serviceId: "pansky-strih", name: "Peter Ukážkový", status: "pending" },
  { day: 1, time: "10:00", serviceId: "styling", name: "Natália Fiktívna", status: "pending", note: "Svadobný účes – skúška." },
  { day: 1, time: "12:00", serviceId: "damsky-strih", name: "Ivana Vzorová", status: "confirmed" },
  { day: 2, time: "09:00", serviceId: "farbenie", name: "Monika Testová", status: "pending" },
  { day: 3, time: "11:30", serviceId: "pansky-strih", name: "Jakub Príkladný", status: "confirmed" },
  { day: 4, time: "10:30", serviceId: "damsky-strih", name: "Lucia Demová", status: "pending" },
  { day: 6, time: "09:00", serviceId: "styling", name: "Ema Fiktívna", status: "pending" },
];

function slug(name: string) {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, ".");
}

function nthOpenDay(today: string, n: number): string {
  let d = today;
  if (n >= 0) {
    while (!isOpenDay(d)) d = addDays(d, 1);
    for (let i = 0; i < n; i++) {
      d = addDays(d, 1);
      while (!isOpenDay(d)) d = addDays(d, 1);
    }
  } else {
    for (let i = 0; i < -n; i++) {
      d = addDays(d, -1);
      while (!isOpenDay(d)) d = addDays(d, -1);
    }
  }
  return d;
}

export function createSeedBookings(now: Date): Booking[] {
  const today = toISODate(now);
  return SEEDS.map((s, i) => {
    const service = getService(s.serviceId);
    const date = nthOpenDay(today, s.day);
    const created = new Date(now);
    created.setDate(created.getDate() - 10 + i);
    return {
      id: `SA-DEMO${String(i + 1).padStart(2, "0")}`,
      serviceId: s.serviceId,
      price: service.price,
      date,
      time: s.time,
      name: s.name,
      email: `${slug(s.name)}@example.com`,
      phone: `+421 900 000 ${String(
        100 + ([...s.name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 900),
      ).slice(-3)}`,
      note: s.note,
      status: s.status,
      createdAt: created.toISOString(),
    };
  });
}
