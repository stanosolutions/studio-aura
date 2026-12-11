"use client";

import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  ArrowDownUp,
  ArrowLeft,
  CalendarClock,
  CalendarDays,
  Check,
  Clock,
  Euro,
  Hourglass,
  Info,
  ListChecks,
  RotateCcw,
  Search,
  StickyNote,
  Trash2,
  Users,
  X,
} from "lucide-react";
import type { Booking, BookingStatus, ServiceId } from "@/lib/types";
import { SERVICES, formatPrice, getService, formatDuration } from "@/lib/services";
import { formatDateShort, formatTimeLabel, parseISODate, timeToMinutes, toISODate, minutesToTime } from "@/lib/schedule";
import { deleteBooking, resetDemoData, setBookingStatus, useBookings, useNow } from "@/lib/store";
import { Logo } from "@/components/Logo";
import { ServiceIcon } from "@/components/ServiceIcon";
import { ConfirmDialog, StatusBadge, Toasts, type Toast } from "./ui";

type Period = "all" | "today" | "upcoming" | "past";
type Tab = "bookings" | "customers";

function normalize(s: string) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function weekdayShort(iso: string) {
  return parseISODate(iso).toLocaleDateString("sk-SK", { weekday: "short" });
}

export function AdminDashboard() {
  const bookings = useBookings();
  const now = useNow();

  return (
    <div className="flex min-h-full flex-1 flex-col bg-cream-50">
      <header className="sticky top-0 z-30 border-b border-cream-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo href="/admin" suffix="Admin" />
            <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-bold tracking-wider text-amber-800 ring-1 ring-amber-200">
              DEMO
            </span>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-cream-300 px-3.5 py-2 text-sm font-medium text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-900"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Späť na web</span>
            <span className="sm:hidden">Web</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 pt-6 sm:px-6">
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm text-amber-900">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            <strong className="font-semibold">Demo administrácia bez prihlásenia.</strong> Táto stránka nie je
            zabezpečená a slúži len na ukážku. Všetky rezervácie sú fiktívne a uložené iba v localStorage tohto
            prehliadača.
          </p>
        </div>

        {!bookings || !now ? <DashboardSkeleton /> : <Dashboard bookings={bookings} now={now} />}
      </main>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Načítavam dáta">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-2xl bg-white ring-1 ring-cream-200" />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-3xl bg-white ring-1 ring-cream-200" />
    </div>
  );
}

function Dashboard({ bookings, now }: { bookings: Booking[]; now: number }) {
  const today = toISODate(new Date(now));

  const [tab, setTab] = useState<Tab>("bookings");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<BookingStatus | "all">("all");
  const [service, setService] = useState<ServiceId | "all">("all");
  const [period, setPeriod] = useState<Period>("all");
  const [sortAsc, setSortAsc] = useState(true);
  const [toDelete, setToDelete] = useState<Booking | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);

  const toast = useCallback((kind: Toast["kind"], text: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  /* ---------- stats ---------- */
  const stats = useMemo(() => {
    const active = bookings.filter((b) => b.status !== "cancelled");
    const todays = active.filter((b) => b.date === today);
    return {
      total: bookings.length,
      active: active.length,
      today: todays.length,
      todayRevenue: todays.reduce((s, b) => s + b.price, 0),
      pending: bookings.filter((b) => b.status === "pending" && b.date >= today).length,
      revenue: bookings.filter((b) => b.status === "confirmed").reduce((s, b) => s + b.price, 0),
      upcoming: active.filter((b) => b.date >= today).length,
    };
  }, [bookings, today]);

  const todaySchedule = useMemo(
    () => bookings.filter((b) => b.date === today).sort((a, b) => a.time.localeCompare(b.time)),
    [bookings, today],
  );

  /* ---------- filtering ---------- */
  const q = normalize(query.trim());
  const filtered = useMemo(() => {
    const list = bookings.filter((b) => {
      if (status !== "all" && b.status !== status) return false;
      if (service !== "all" && b.serviceId !== service) return false;
      if (period === "today" && b.date !== today) return false;
      if (period === "upcoming" && b.date < today) return false;
      if (period === "past" && b.date >= today) return false;
      if (q) {
        const hay = normalize(`${b.name} ${b.email} ${b.phone} ${b.id} ${getService(b.serviceId).name}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    list.sort((a, b) => {
      const c = `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);
      return sortAsc ? c : -c;
    });
    return list;
  }, [bookings, status, service, period, q, today, sortAsc]);

  const statusCounts = useMemo(() => {
    const c = { all: bookings.length, pending: 0, confirmed: 0, cancelled: 0 };
    bookings.forEach((b) => c[b.status]++);
    return c;
  }, [bookings]);

  const customers = useMemo(() => {
    const map = new Map<
      string,
      { name: string; email: string; phone: string; count: number; spent: number; last: string | null; next: string | null }
    >();
    bookings.forEach((b) => {
      const key = b.email.toLowerCase();
      const c = map.get(key) ?? { name: b.name, email: b.email, phone: b.phone, count: 0, spent: 0, last: null, next: null };
      c.count++;
      if (b.status !== "cancelled") {
        c.spent += b.price;
        const when = `${b.date} ${b.time}`;
        if (b.date < today) {
          if (!c.last || when > c.last) c.last = when;
        } else if (!c.next || when < c.next) c.next = when;
      }
      c.name = b.name;
      c.phone = b.phone;
      map.set(key, c);
    });
    return [...map.values()]
      .filter((c) => !q || normalize(`${c.name} ${c.email} ${c.phone}`).includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, "sk"));
  }, [bookings, today, q]);

  const filtersActive = query !== "" || status !== "all" || service !== "all" || period !== "all";
  const clearFilters = () => {
    setQuery("");
    setStatus("all");
    setService("all");
    setPeriod("all");
  };

  /* ---------- actions ---------- */
  const changeStatus = (b: Booking, next: BookingStatus) => {
    const res = setBookingStatus(b.id, next);
    if (!res.ok) return toast("error", res.error);
    toast(
      "success",
      next === "confirmed"
        ? `Rezervácia ${b.id} bola potvrdená.`
        : next === "cancelled"
          ? `Rezervácia ${b.id} bola zrušená.`
          : `Rezervácia ${b.id} je opäť čakajúca.`,
    );
  };

  const handleDelete = () => {
    if (!toDelete) return;
    deleteBooking(toDelete.id);
    toast("success", `Rezervácia ${toDelete.id} bola odstránená.`);
    setToDelete(null);
  };

  const closeDelete = useCallback(() => setToDelete(null), []);
  const closeReset = useCallback(() => setConfirmReset(false), []);

  const showCustomer = (email: string) => {
    setTab("bookings");
    setStatus("all");
    setService("all");
    setPeriod("all");
    setQuery(email);
    requestAnimationFrame(() => listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const showToday = () => {
    setTab("bookings");
    setPeriod("today");
    setStatus("all");
    requestAnimationFrame(() => listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const todayLabel = parseISODate(today).toLocaleDateString("sk-SK", { weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-ink-500 first-letter:uppercase">{todayLabel}</p>
          <h1 className="mt-1 font-display text-3xl font-normal tracking-tight text-ink-900 sm:text-4xl">Prehľad rezervácií</h1>
        </div>
        <button
          type="button"
          onClick={() => setConfirmReset(true)}
          className="inline-flex h-10 items-center gap-2 self-start rounded-full border border-cream-300 bg-white px-4 text-sm font-medium text-ink-700 transition-colors hover:border-ink-300 hover:text-ink-900 sm:self-auto"
        >
          <RotateCcw className="size-4" aria-hidden="true" />
          Obnoviť demo dáta
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard icon={<ListChecks className="size-4.5" />} label="Všetky rezervácie" value={stats.total} sub={`${stats.upcoming} nadchádzajúcich`} />
        <StatCard
          icon={<CalendarClock className="size-4.5" />}
          label="Dnes"
          value={stats.today}
          sub={`v hodnote ${formatPrice(stats.todayRevenue)}`}
          accent
          onClick={showToday}
        />
        <StatCard
          icon={<Hourglass className="size-4.5" />}
          label="Čaká na potvrdenie"
          value={stats.pending}
          sub="nadchádzajúce"
          onClick={() => {
            setTab("bookings");
            setStatus("pending");
            setPeriod("upcoming");
            requestAnimationFrame(() => listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
          }}
        />
        <StatCard icon={<Euro className="size-4.5" />} label="Potvrdené tržby" value={formatPrice(stats.revenue)} sub="súčet potvrdených" />
      </div>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1fr_320px]">
        {/* Main panel */}
        <div ref={listRef} className="scroll-mt-20 overflow-hidden rounded-3xl border border-cream-200 bg-white shadow-soft">
          {/* Tabs */}
          <div className="flex gap-1 border-b border-cream-200 px-3 pt-3 sm:px-5" role="tablist">
            {(
              [
                ["bookings", "Rezervácie", <CalendarDays key="i" className="size-4" />, filtered.length],
                ["customers", "Zákazníci", <Users key="i" className="size-4" />, customers.length],
              ] as const
            ).map(([id, label, icon, count]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`-mb-px inline-flex items-center gap-2 border-b-2 px-3.5 pb-3 pt-1.5 text-sm font-semibold transition-colors ${
                  tab === id ? "border-ink-900 text-ink-900" : "border-transparent text-ink-400 hover:text-ink-700"
                }`}
              >
                {icon}
                {label}
                <span className={`rounded-full px-2 py-0.5 text-xs ${tab === id ? "bg-ink-900 text-cream-50" : "bg-cream-100 text-ink-500"}`}>
                  {count}
                </span>
              </button>
            ))}
          </div>

          {/* Toolbar */}
          <div className="space-y-3 border-b border-cream-200 bg-cream-50/60 p-3 sm:p-5">
            <div className="flex flex-col gap-3 md:flex-row">
              <label className="relative flex-1">
                <span className="sr-only">Hľadať</span>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-400" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={tab === "bookings" ? "Hľadať meno, e-mail, telefón alebo kód…" : "Hľadať zákazníka…"}
                  className="h-11 w-full rounded-xl border border-cream-300 bg-white pl-10 pr-3 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-ink-300 focus:border-sage-600 focus:ring-4 focus:ring-sage-100"
                />
              </label>
              {tab === "bookings" && (
                <div className="grid grid-cols-2 gap-3 sm:flex">
                  <Select
                    label="Služba"
                    value={service}
                    onChange={(v) => setService(v as ServiceId | "all")}
                    options={[["all", "Všetky služby"], ...SERVICES.map((s) => [s.id, s.name] as [string, string])]}
                  />
                  <Select
                    label="Obdobie"
                    value={period}
                    onChange={(v) => setPeriod(v as Period)}
                    options={[
                      ["all", "Celé obdobie"],
                      ["today", "Dnes"],
                      ["upcoming", "Nadchádzajúce"],
                      ["past", "Minulé"],
                    ]}
                  />
                </div>
              )}
            </div>
            {tab === "bookings" && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrovať podľa stavu">
                  {(
                    [
                      ["all", "Všetky"],
                      ["pending", "Čakajúce"],
                      ["confirmed", "Potvrdené"],
                      ["cancelled", "Zrušené"],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setStatus(id)}
                      aria-pressed={status === id}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                        status === id ? "bg-ink-900 text-cream-50" : "bg-white text-ink-700 ring-1 ring-cream-300 hover:ring-ink-300"
                      }`}
                    >
                      {label} <span className="opacity-60">{statusCounts[id]}</span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  {filtersActive && (
                    <button type="button" onClick={clearFilters} className="inline-flex items-center gap-1 text-xs font-semibold text-ink-500 hover:text-ink-900">
                      <X className="size-3.5" aria-hidden="true" />
                      Zrušiť filtre
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setSortAsc((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink-700 ring-1 ring-cream-300 hover:ring-ink-300"
                  >
                    <ArrowDownUp className="size-3.5" aria-hidden="true" />
                    {sortAsc ? "Najstaršie prvé" : "Najnovšie prvé"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {tab === "bookings" ? (
            <BookingList
              items={filtered}
              today={today}
              onStatus={changeStatus}
              onDelete={setToDelete}
              empty={
                <EmptyState
                  title={bookings.length === 0 ? "Zatiaľ žiadne rezervácie" : "Nič sme nenašli"}
                  text={bookings.length === 0 ? "Vytvorte rezerváciu na hlavnej stránke alebo obnovte demo dáta." : "Skúste zmeniť vyhľadávanie alebo filtre."}
                  action={filtersActive ? { label: "Zrušiť filtre", onClick: clearFilters } : undefined}
                />
              }
            />
          ) : (
            <CustomerList customers={customers} today={today} onShow={showCustomer} />
          )}
        </div>

        {/* Side: today */}
        <aside className="space-y-6 xl:sticky xl:top-22">
          <div className="overflow-hidden rounded-3xl bg-ink-900 text-cream-50 shadow-lift">
            <div className="flex items-center justify-between px-5 pb-3 pt-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-300">Dnešný program</p>
                <p className="mt-1 text-sm text-ink-300">
                  {stats.today} {stats.today === 1 ? "rezervácia" : stats.today >= 2 && stats.today <= 4 ? "rezervácie" : "rezervácií"}
                </p>
              </div>
              <button type="button" onClick={showToday} className="text-xs font-semibold text-sage-300 hover:text-sage-200">
                Zobraziť v zozname
              </button>
            </div>
            {todaySchedule.length === 0 ? (
              <p className="px-5 pb-6 pt-2 text-sm text-ink-400">Na dnes nie sú žiadne rezervácie.</p>
            ) : (
              <ol className="space-y-1 px-3 pb-4">
                {todaySchedule.map((b) => {
                  const s = getService(b.serviceId);
                  const nowMin = new Date(now).getHours() * 60 + new Date(now).getMinutes();
                  const start = timeToMinutes(b.time);
                  const live = b.status !== "cancelled" && nowMin >= start && nowMin < start + s.duration;
                  return (
                    <li
                      key={b.id}
                      className={`flex gap-3 rounded-2xl px-3 py-3 ${live ? "bg-white/10 ring-1 ring-sage-300/40" : ""} ${b.status === "cancelled" ? "opacity-45" : ""}`}
                    >
                      <div className="w-12 shrink-0 text-right">
                        <p className="font-semibold tabular-nums">{formatTimeLabel(b.time)}</p>
                        <p className="text-xs tabular-nums text-ink-400">{formatTimeLabel(minutesToTime(start + s.duration))}</p>
                      </div>
                      <div className={`w-0.5 shrink-0 rounded-full ${b.status === "confirmed" ? "bg-sage-300" : b.status === "pending" ? "bg-amber-400" : "bg-ink-500"}`} />
                      <div className="min-w-0 flex-1">
                        <p className={`truncate font-medium ${b.status === "cancelled" ? "line-through" : ""}`}>{b.name}</p>
                        <p className="truncate text-xs text-ink-300">
                          {s.name} · {formatPrice(b.price)}
                          {live && <span className="ml-1.5 font-semibold text-sage-300">● práve prebieha</span>}
                          {b.status === "pending" && <span className="ml-1.5 text-amber-300">· čaká</span>}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          <div className="rounded-3xl border border-cream-200 bg-white p-5 shadow-soft">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ink-400">Podľa služieb</p>
            <ul className="mt-4 space-y-3.5">
              {SERVICES.map((s) => {
                const count = bookings.filter((b) => b.serviceId === s.id && b.status !== "cancelled").length;
                const pct = stats.active ? Math.round((count / stats.active) * 100) : 0;
                return (
                  <li key={s.id}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 font-medium text-ink-900">
                        <ServiceIcon id={s.id} className="size-4 text-ink-400" />
                        {s.name}
                      </span>
                      <span className="tabular-nums text-ink-500">{count}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-cream-100">
                      <div className="h-full rounded-full bg-sage-500 transition-[width] duration-500" style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={!!toDelete}
        title="Odstrániť rezerváciu?"
        description={
          toDelete && (
            <>
              Rezervácia <strong className="text-ink-900">{toDelete.id}</strong> ({toDelete.name},{" "}
              {formatDateShort(toDelete.date)} o {formatTimeLabel(toDelete.time)}) bude natrvalo odstránená. Túto akciu nie je
              možné vrátiť späť.
            </>
          )
        }
        confirmLabel="Odstrániť"
        onConfirm={handleDelete}
        onCancel={closeDelete}
      />
      <ConfirmDialog
        open={confirmReset}
        title="Obnoviť demo dáta?"
        description="Všetky aktuálne rezervácie v tomto prehliadači budú nahradené pôvodnými ukážkovými dátami."
        confirmLabel="Obnoviť"
        onConfirm={() => {
          resetDemoData();
          setConfirmReset(false);
          clearFilters();
          toast("success", "Demo dáta boli obnovené.");
        }}
        onCancel={closeReset}
      />
      <Toasts toasts={toasts} onDismiss={(id) => setToasts((t) => t.filter((x) => x.id !== id))} />
    </>
  );
}

/* ------------------------------------------------------------------ */

function StatCard({
  icon,
  label,
  value,
  sub,
  accent,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub: string;
  accent?: boolean;
  onClick?: () => void;
}) {
  const content = (
    <>
      <div className="flex items-center justify-between">
        <span className={`text-xs font-semibold sm:text-sm ${accent ? "text-sage-100" : "text-ink-500"}`}>{label}</span>
        <span className={`grid size-8 place-items-center rounded-full ${accent ? "bg-white/15 text-cream-50" : "bg-cream-100 text-ink-700"}`}>
          {icon}
        </span>
      </div>
      <p className="mt-3 font-display text-3xl font-medium tracking-tight sm:text-4xl">{value}</p>
      <p className={`mt-1 text-xs ${accent ? "text-sage-100" : "text-ink-400"}`}>{sub}</p>
    </>
  );
  const cls = `rounded-2xl p-4 text-left sm:p-5 ${
    accent ? "bg-sage-700 text-cream-50 shadow-lift" : "border border-cream-200 bg-white text-ink-900 shadow-soft"
  }`;
  return onClick ? (
    <button type="button" onClick={onClick} className={`${cls} transition-transform hover:-translate-y-0.5`}>
      {content}
    </button>
  ) : (
    <div className={cls}>{content}</div>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: [string, string][];
}) {
  return (
    <label className="block">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 w-full cursor-pointer rounded-xl border border-cream-300 bg-white px-3 text-sm font-medium text-ink-900 outline-none focus:border-sage-600 focus:ring-4 focus:ring-sage-100 sm:w-auto"
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

function EmptyState({ title, text, action }: { title: string; text: string; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-cream-100 text-ink-400">
        <Search className="size-5" aria-hidden="true" />
      </span>
      <p className="mt-4 font-semibold text-ink-900">{title}</p>
      <p className="mt-1 text-sm text-ink-500">{text}</p>
      {action && (
        <button type="button" onClick={action.onClick} className="mt-4 rounded-full bg-ink-900 px-4 py-2 text-sm font-semibold text-cream-50 hover:bg-sage-800">
          {action.label}
        </button>
      )}
    </div>
  );
}

function RowActions({
  b,
  onStatus,
  onDelete,
}: {
  b: Booking;
  onStatus: (b: Booking, s: BookingStatus) => void;
  onDelete: (b: Booking) => void;
}) {
  const btn = "inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors";
  return (
    <div className="flex flex-wrap items-center gap-1.5 md:justify-end">
      {b.status !== "confirmed" && (
        <button type="button" onClick={() => onStatus(b, "confirmed")} className={`${btn} bg-sage-700 text-cream-50 hover:bg-sage-800`} title="Potvrdiť rezerváciu">
          <Check className="size-3.5" aria-hidden="true" />
          {b.status === "cancelled" ? "Obnoviť" : "Potvrdiť"}
        </button>
      )}
      {b.status !== "cancelled" && (
        <button type="button" onClick={() => onStatus(b, "cancelled")} className={`${btn} bg-white text-ink-700 ring-1 ring-cream-300 hover:ring-ink-300`} title="Zrušiť rezerváciu">
          <X className="size-3.5" aria-hidden="true" />
          Zrušiť
        </button>
      )}
      <button
        type="button"
        onClick={() => onDelete(b)}
        className={`${btn} w-9 px-0 text-ink-400 hover:bg-red-50 hover:text-red-600`}
        aria-label={`Odstrániť rezerváciu ${b.id}`}
        title="Odstrániť"
      >
        <Trash2 className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function BookingList({
  items,
  today,
  onStatus,
  onDelete,
  empty,
}: {
  items: Booking[];
  today: string;
  onStatus: (b: Booking, s: BookingStatus) => void;
  onDelete: (b: Booking) => void;
  empty: React.ReactNode;
}) {
  if (items.length === 0) return <>{empty}</>;

  return (
    <>
      {/* Desktop table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-cream-200 text-xs font-semibold uppercase tracking-wider text-ink-400">
              <th className="px-5 py-3 font-semibold">Zákazník</th>
              <th className="px-3 py-3 font-semibold">Služba</th>
              <th className="px-3 py-3 font-semibold">Termín</th>
              <th className="px-3 py-3 font-semibold">Stav</th>
              <th className="px-5 py-3 text-right font-semibold">Akcie</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-cream-200">
            {items.map((b) => {
              const s = getService(b.serviceId);
              return (
                <tr key={b.id} className={`align-top transition-colors hover:bg-cream-50/70 ${b.status === "cancelled" ? "text-ink-400" : ""}`}>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-ink-900">{b.name}</p>
                    <p className="text-xs text-ink-500">{b.email}</p>
                    <p className="text-xs text-ink-500">{b.phone}</p>
                    {b.note && (
                      <p className="mt-1.5 flex max-w-xs items-start gap-1 text-xs italic text-ink-500">
                        <StickyNote className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                        {b.note}
                      </p>
                    )}
                    <p className="mt-1 font-mono text-[11px] text-ink-300">{b.id}</p>
                  </td>
                  <td className="px-3 py-4">
                    <p className="flex items-center gap-1.5 font-medium text-ink-900">
                      <ServiceIcon id={b.serviceId} className="size-3.5 text-ink-400" />
                      {s.name}
                    </p>
                    <p className="text-xs text-ink-500">
                      {formatPrice(b.price)} · {formatDuration(s.duration)}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-4">
                    <p className="font-medium text-ink-900">
                      {formatDateShort(b.date)} <span className="font-normal text-ink-400">{weekdayShort(b.date)}</span>
                    </p>
                    <p className="flex items-center gap-1 text-xs text-ink-500">
                      <Clock className="size-3" aria-hidden="true" />
                      {formatTimeLabel(b.time)} – {formatTimeLabel(minutesToTime(timeToMinutes(b.time) + s.duration))}
                      {b.date === today && <span className="ml-1 rounded bg-sage-100 px-1.5 text-[10px] font-bold uppercase text-sage-800">Dnes</span>}
                    </p>
                  </td>
                  <td className="px-3 py-4">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-5 py-4">
                    <RowActions b={b} onStatus={onStatus} onDelete={onDelete} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="divide-y divide-cream-200 md:hidden">
        {items.map((b) => {
          const s = getService(b.serviceId);
          return (
            <li key={b.id} className={`space-y-3 p-4 ${b.status === "cancelled" ? "bg-cream-50/60" : ""}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink-900">{b.name}</p>
                  <p className="truncate text-xs text-ink-500">{b.email}</p>
                  <p className="text-xs text-ink-500">{b.phone}</p>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-cream-50 p-3 text-sm">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Služba</p>
                  <p className="font-medium text-ink-900">{s.name}</p>
                  <p className="text-xs text-ink-500">{formatPrice(b.price)}</p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-400">Termín</p>
                  <p className="font-medium text-ink-900">
                    {formatDateShort(b.date)} <span className="font-normal text-ink-400">{weekdayShort(b.date)}</span>
                  </p>
                  <p className="text-xs text-ink-500">
                    {formatTimeLabel(b.time)}
                    {b.date === today && <span className="ml-1 rounded bg-sage-100 px-1.5 text-[10px] font-bold uppercase text-sage-800">Dnes</span>}
                  </p>
                </div>
              </div>
              {b.note && (
                <p className="flex items-start gap-1.5 text-xs italic text-ink-500">
                  <StickyNote className="mt-0.5 size-3 shrink-0" aria-hidden="true" />
                  {b.note}
                </p>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-ink-300">{b.id}</span>
                <RowActions b={b} onStatus={onStatus} onDelete={onDelete} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

function CustomerList({
  customers,
  today,
  onShow,
}: {
  customers: { name: string; email: string; phone: string; count: number; spent: number; last: string | null; next: string | null }[];
  today: string;
  onShow: (email: string) => void;
}) {
  if (customers.length === 0) return <EmptyState title="Žiadni zákazníci" text="Skúste upraviť vyhľadávanie." />;

  const fmt = (when: string | null) => {
    if (!when) return "—";
    const [d, t] = when.split(" ");
    return `${d === today ? "Dnes" : formatDateShort(d)}, ${formatTimeLabel(t)}`;
  };

  return (
    <ul className="divide-y divide-cream-200">
      {customers.map((c) => {
        const initials = c.name
          .split(" ")
          .map((p) => p[0])
          .slice(0, 2)
          .join("");
        return (
          <li key={c.email} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-5">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sage-100 text-sm font-bold text-sage-800">{initials}</span>
              <div className="min-w-0">
                <p className="truncate font-semibold text-ink-900">{c.name}</p>
                <p className="truncate text-xs text-ink-500">
                  {c.email} · {c.phone}
                </p>
              </div>
            </div>
            <dl className="grid grid-cols-3 gap-3 text-xs sm:w-auto sm:min-w-[400px]">
              <div>
                <dt className="text-ink-400">Rezervácie</dt>
                <dd className="font-semibold text-ink-900">{c.count}</dd>
              </div>
              <div>
                <dt className="text-ink-400">Hodnota</dt>
                <dd className="font-semibold text-ink-900">{formatPrice(c.spent)}</dd>
              </div>
              <div>
                <dt className="text-ink-400">{c.next ? "Najbližšia" : "Posledná"}</dt>
                <dd className="font-semibold text-ink-900">{fmt(c.next ?? c.last)}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => onShow(c.email)}
              className="self-start rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-ink-700 ring-1 ring-cream-300 hover:ring-ink-300 sm:self-auto"
            >
              Rezervácie →
            </button>
          </li>
        );
      })}
    </ul>
  );
}
