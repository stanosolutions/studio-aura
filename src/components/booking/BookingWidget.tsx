"use client";

import { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  Check,
  Clock,
  Loader2,
  Mail,
  Phone,
  Sun,
  Sunset,
  User,
} from "lucide-react";
import type { Booking, ServiceId } from "@/lib/types";
import { SERVICES, formatDuration, formatPrice, getService } from "@/lib/services";
import {
  BOOKING_HORIZON_DAYS,
  addDays,
  formatDateLong,
  formatTimeLabel,
  getSlots,
  isOpenDay,
  toISODate,
} from "@/lib/schedule";
import { createBooking, useBookings, useNow } from "@/lib/store";
import { validateContact, type ContactFields } from "@/lib/validation";
import { ServiceIcon } from "@/components/ServiceIcon";
import { Calendar, type DayState } from "./Calendar";
import { Field } from "./Field";
import { Confirmation } from "./Confirmation";

export function BookingWidget() {
  const bookings = useBookings();
  const now = useNow();
  if (!bookings || !now) return <BookingSkeleton />;
  return <BookingFlow bookings={bookings} now={now} />;
}

function BookingSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]" aria-busy="true" aria-label="Načítavam rezervačný formulár">
      <div className="h-[640px] animate-pulse rounded-3xl bg-white/70 ring-1 ring-cream-200" />
      <div className="hidden h-80 animate-pulse rounded-3xl bg-white/70 ring-1 ring-cream-200 lg:block" />
    </div>
  );
}

const EMPTY_CONTACT: ContactFields = { name: "", email: "", phone: "", note: "" };

interface StepErrors {
  service?: string;
  date?: string;
  time?: string;
  consent?: string;
}

function BookingFlow({ bookings, now }: { bookings: Booking[]; now: number }) {
  const nowDate = useMemo(() => new Date(now), [now]);
  const today = toISODate(nowDate);
  const maxDate = addDays(today, BOOKING_HORIZON_DAYS);

  const [serviceId, setServiceId] = useState<ServiceId | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [contact, setContact] = useState<ContactFields>(EMPTY_CONTACT);
  const [touched, setTouched] = useState<Partial<Record<keyof ContactFields, boolean>>>({});
  const [consent, setConsent] = useState(false);
  const [stepErrors, setStepErrors] = useState<StepErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [confirmed, setConfirmed] = useState<Booking | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const service = serviceId ? getService(serviceId) : null;
  const duration = service?.duration ?? 30;

  const slots = date ? getSlots(date, duration, bookings, nowDate) : [];

  // A previously chosen time stays selected only while it is still free.
  const selectedTime = time && slots.some((s) => s.time === time && s.available) ? time : null;
  const timeWasLost = time !== null && selectedTime === null;

  const getDayState = (iso: string): DayState => {
    if (iso < today || iso > maxDate) return "disabled";
    if (!isOpenDay(iso)) return "closed";
    const daySlots = getSlots(iso, duration, bookings, nowDate);
    if (daySlots.some((s) => s.available)) return "available";
    // Today after the last slot has passed is simply over, not "fully booked".
    if (iso === today && getSlots(iso, duration, [], nowDate).every((s) => !s.available)) return "disabled";
    return "full";
  };
  // A previously chosen date stays valid only while it has a free slot.
  const selectedDate = date && getDayState(date) === "available" ? date : null;

  const contactErrors = validateContact(contact);
  const visibleError = (k: keyof ContactFields) => (touched[k] || submitted ? contactErrors[k] : undefined);

  const morning = slots.filter((s) => Number(s.time.slice(0, 2)) < 12);
  const afternoon = slots.filter((s) => Number(s.time.slice(0, 2)) >= 12);

  const updateContact = (k: keyof ContactFields) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setContact((c) => ({ ...c, [k]: e.target.value }));
  const blur = (k: keyof ContactFields) => () => setTouched((t) => ({ ...t, [k]: true }));

  const reset = () => {
    setServiceId(null);
    setDate(null);
    setTime(null);
    setContact(EMPTY_CONTACT);
    setTouched({});
    setConsent(false);
    setStepErrors({});
    setSubmitError(null);
    setSubmitted(false);
    setConfirmed(null);
    requestAnimationFrame(() => rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitted(true);
    setSubmitError(null);

    const errs: StepErrors = {};
    if (!serviceId) errs.service = "Vyberte si službu.";
    if (!selectedDate) errs.date = "Vyberte si dátum.";
    if (!selectedTime) errs.time = selectedDate ? "Vyberte si voľný čas." : "Najprv vyberte dátum, potom čas.";
    if (!consent) errs.consent = "Pre dokončenie rezervácie je potrebný súhlas.";
    setStepErrors(errs);

    const hasErrors = Object.keys(errs).length > 0 || Object.keys(contactErrors).length > 0;
    if (hasErrors) {
      const order = ["service", "date", "time", "name", "email", "phone", "note", "consent"];
      const firstKey = order.find((k) => k in errs || k in contactErrors);
      const target = document.querySelector<HTMLElement>(`[data-anchor="${firstKey}"]`);
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      const input = target?.querySelector<HTMLElement>("input, button");
      if (input && (firstKey === "name" || firstKey === "email" || firstKey === "phone")) input.focus({ preventScroll: true });
      return;
    }

    setSubmitting(true);
    await new Promise((r) => setTimeout(r, 650)); // simulate a network round-trip
    const result = createBooking({
      serviceId: serviceId!,
      date: selectedDate!,
      time: selectedTime!,
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
      note: contact.note,
    });
    setSubmitting(false);

    if (!result.ok) {
      setSubmitError(result.error);
      setTime(null);
      document.querySelector('[data-anchor="time"]')?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setConfirmed(result.booking);
    requestAnimationFrame(() => rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  if (confirmed) {
    return (
      <div ref={rootRef} className="scroll-mt-24">
        <Confirmation booking={confirmed} onNew={reset} />
      </div>
    );
  }

  const stepDone = [!!serviceId, !!selectedDate, !!selectedTime, Object.keys(contactErrors).length === 0];

  return (
    <div ref={rootRef} className="scroll-mt-24">
      <form onSubmit={handleSubmit} noValidate className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          {/* 1 — Service */}
          <Step number={1} title="Vyberte službu" done={stepDone[0]} anchor="service" error={stepErrors.service && !serviceId ? stepErrors.service : undefined}>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2" role="radiogroup" aria-label="Služby">
              {SERVICES.map((s) => {
                const active = s.id === serviceId;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setServiceId(s.id)}
                    className={`group relative flex gap-4 rounded-2xl border p-4 text-left transition-all ${
                      active
                        ? "border-sage-600 bg-sage-50 ring-4 ring-sage-100"
                        : "border-cream-200 bg-white hover:-translate-y-0.5 hover:border-cream-300 hover:shadow-soft"
                    }`}
                  >
                    <span
                      className={`grid size-11 shrink-0 place-items-center rounded-xl transition-colors ${
                        active ? "bg-sage-700 text-cream-50" : "bg-cream-100 text-ink-700 group-hover:bg-sage-100 group-hover:text-sage-800"
                      }`}
                    >
                      <ServiceIcon id={s.id} className="size-5" strokeWidth={1.75} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="font-semibold text-ink-900">{s.name}</span>
                        <span className="whitespace-nowrap font-display text-lg font-medium text-ink-900">{formatPrice(s.price)}</span>
                      </span>
                      <span className="mt-0.5 block text-sm leading-snug text-ink-500">{s.description}</span>
                      <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-ink-400">
                        <Clock className="size-3.5" aria-hidden="true" />
                        {formatDuration(s.duration)}
                      </span>
                    </span>
                    {active && (
                      <span className="animate-pop absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-sage-700 text-cream-50 ring-4 ring-cream-50">
                        <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </Step>

          {/* 2 + 3 — Date & time */}
          <div className="grid gap-5 xl:grid-cols-2">
            <Step number={2} title="Vyberte dátum" done={stepDone[1]} anchor="date" error={stepErrors.date && !selectedDate ? stepErrors.date : undefined}>
              <Calendar
                today={today}
                maxDate={maxDate}
                selected={selectedDate}
                onSelect={(iso) => {
                  setDate(iso);
                  setSubmitError(null);
                }}
                getDayState={getDayState}
              />
            </Step>

            <Step number={3} title="Vyberte čas" done={stepDone[2]} anchor="time" error={stepErrors.time && !selectedTime ? stepErrors.time : undefined}>
              {submitError && (
                <p className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-800 ring-1 ring-red-200" role="alert">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  {submitError}
                </p>
              )}
              {timeWasLost && !submitError && (
                <p className="mb-4 rounded-xl bg-cream-100 px-3.5 py-3 text-sm text-ink-700">
                  Pôvodne zvolený čas nie je pre túto službu dostupný. Vyberte prosím iný.
                </p>
              )}
              {!selectedDate ? (
                <EmptyHint icon={<CalendarDays className="size-5" />} text="Najprv si v kalendári vyberte dátum." />
              ) : (
                <div className="space-y-5">
                  <p className="text-sm text-ink-500">
                    <span className="font-medium text-ink-900 first-letter:uppercase inline-block">{formatDateLong(selectedDate)}</span>
                    {!service && <span className="block text-xs text-ink-400">Dostupnosť sa upresní po výbere služby.</span>}
                  </p>
                  <SlotGroup label="Dopoludnie" icon={<Sun className="size-3.5" />} slots={morning} selected={selectedTime} onSelect={(t) => { setTime(t); setSubmitError(null); }} />
                  <SlotGroup label="Popoludnie" icon={<Sunset className="size-3.5" />} slots={afternoon} selected={selectedTime} onSelect={(t) => { setTime(t); setSubmitError(null); }} />
                </div>
              )}
            </Step>
          </div>

          {/* 4 — Contact */}
          <Step number={4} title="Vaše údaje" done={stepDone[3]} anchor="contact">
            <div className="grid gap-4 sm:grid-cols-2">
              <div data-anchor="name" className="sm:col-span-2">
                <Field
                  id="name"
                  label="Meno a priezvisko"
                  placeholder="napr. Jana Nováková"
                  autoComplete="name"
                  icon={<User className="size-4" />}
                  value={contact.name}
                  onChange={updateContact("name")}
                  onBlur={blur("name")}
                  error={visibleError("name")}
                  maxLength={60}
                />
              </div>
              <div data-anchor="email">
                <Field
                  id="email"
                  type="email"
                  inputMode="email"
                  label="E-mail"
                  placeholder="jana@example.com"
                  autoComplete="email"
                  icon={<Mail className="size-4" />}
                  value={contact.email}
                  onChange={updateContact("email")}
                  onBlur={blur("email")}
                  error={visibleError("email")}
                  maxLength={100}
                />
              </div>
              <div data-anchor="phone">
                <Field
                  id="phone"
                  type="tel"
                  inputMode="tel"
                  label="Telefón"
                  placeholder="+421 900 123 456"
                  autoComplete="tel"
                  icon={<Phone className="size-4" />}
                  value={contact.phone}
                  onChange={updateContact("phone")}
                  onBlur={blur("phone")}
                  error={visibleError("phone")}
                  maxLength={20}
                />
              </div>
              <div data-anchor="note" className="sm:col-span-2">
                <label htmlFor="note" className="mb-1.5 flex justify-between text-sm font-medium text-ink-700">
                  <span>
                    Poznámka <span className="font-normal text-ink-400">(nepovinné)</span>
                  </span>
                  <span className={`text-xs font-normal ${contact.note.length > 300 ? "text-red-700" : "text-ink-400"}`}>
                    {contact.note.length}/300
                  </span>
                </label>
                <textarea
                  id="note"
                  rows={3}
                  value={contact.note}
                  onChange={updateContact("note")}
                  onBlur={blur("note")}
                  placeholder="Napr. dĺžka vlasov, želaný odtieň…"
                  aria-invalid={!!visibleError("note")}
                  className="w-full resize-none rounded-xl border border-cream-300 bg-white px-3.5 py-3 text-[15px] text-ink-900 outline-none transition-[border-color,box-shadow] placeholder:text-ink-300 hover:border-ink-300 focus:border-sage-600 focus:ring-4 focus:ring-sage-100"
                />
                {visibleError("note") && <p className="mt-1.5 text-sm text-red-700">{visibleError("note")}</p>}
              </div>
            </div>
          </Step>
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-24">
          <div className="overflow-hidden rounded-3xl bg-ink-900 text-cream-50 shadow-lift">
            <div className="px-6 pb-5 pt-6">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-300">Súhrn rezervácie</p>
              <dl className="mt-5 space-y-4 text-sm">
                <SummaryRow label="Služba" value={service ? service.name : null} placeholder="Nevybraná" />
                <SummaryRow label="Trvanie" value={service ? formatDuration(service.duration) : null} placeholder="—" />
                <SummaryRow label="Dátum" value={selectedDate ? formatDateLong(selectedDate) : null} placeholder="Nevybraný" />
                <SummaryRow label="Čas" value={selectedTime ? formatTimeLabel(selectedTime) : null} placeholder="Nevybraný" />
              </dl>
            </div>
            <div className="flex items-end justify-between border-t border-white/10 px-6 py-5">
              <span className="text-sm text-ink-300">Cena</span>
              <span className="font-display text-3xl font-medium">{service ? formatPrice(service.price) : "—"}</span>
            </div>
            <div className="space-y-4 bg-ink-950/60 px-6 py-5">
              <div data-anchor="consent">
                <label className="flex cursor-pointer items-start gap-3 text-sm text-ink-300">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 size-4.5 shrink-0 cursor-pointer accent-sage-500"
                    aria-invalid={!!(stepErrors.consent && !consent)}
                  />
                  <span>Súhlasím so spracovaním údajov na účely rezervácie (demo – údaje zostávajú len vo vašom prehliadači).</span>
                </label>
                {stepErrors.consent && !consent && (
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-red-300">
                    <AlertCircle className="size-3.5" aria-hidden="true" />
                    {stepErrors.consent}
                  </p>
                )}
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-sage-300 text-sm font-bold text-ink-900 transition-colors hover:bg-sage-200 disabled:cursor-wait disabled:opacity-80"
              >
                {submitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Odosielam…
                  </>
                ) : (
                  <>
                    Potvrdiť rezerváciu
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </>
                )}
              </button>
              {submitted && (Object.keys(stepErrors).length > 0 || Object.keys(contactErrors).length > 0) && !submitting && (
                <p className="text-center text-xs text-red-300" role="alert">
                  Skontrolujte prosím označené polia.
                </p>
              )}
              <p className="text-center text-xs text-ink-400">Bez registrácie · Platba až v salóne</p>
            </div>
          </div>
        </aside>
      </form>
    </div>
  );
}

function Step({
  number,
  title,
  done,
  anchor,
  error,
  children,
}: {
  number: number;
  title: string;
  done: boolean;
  anchor: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      data-anchor={anchor}
      className={`rounded-3xl border bg-white p-5 shadow-soft transition-colors sm:p-7 ${error ? "border-red-300" : "border-cream-200"}`}
      aria-labelledby={`step-${anchor}`}
    >
      <div className="mb-5 flex items-center gap-3">
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold transition-colors ${
            done ? "bg-sage-700 text-cream-50" : "bg-cream-100 text-ink-700"
          }`}
          aria-hidden="true"
        >
          {done ? <Check className="size-4" strokeWidth={3} /> : number}
        </span>
        <h3 id={`step-${anchor}`} className="font-display text-xl font-medium tracking-tight text-ink-900">
          {title}
        </h3>
      </div>
      {error && (
        <p className="-mt-2 mb-4 flex items-center gap-1.5 text-sm font-medium text-red-700" role="alert">
          <AlertCircle className="size-4" aria-hidden="true" />
          {error}
        </p>
      )}
      {children}
    </section>
  );
}

function SlotGroup({
  label,
  icon,
  slots,
  selected,
  onSelect,
}: {
  label: string;
  icon: React.ReactNode;
  slots: { time: string; available: boolean }[];
  selected: string | null;
  onSelect: (t: string) => void;
}) {
  if (slots.length === 0) return null;
  const free = slots.filter((s) => s.available).length;
  return (
    <div>
      <p className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-400">
        {icon}
        {label}
        <span className="font-normal normal-case tracking-normal">· {free === 0 ? "obsadené" : `${free} voľných`}</span>
      </p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {slots.map((s) => {
          const active = s.time === selected;
          return (
            <button
              key={s.time}
              type="button"
              disabled={!s.available}
              onClick={() => onSelect(s.time)}
              aria-pressed={active}
              aria-label={`${formatTimeLabel(s.time)}${s.available ? "" : ", obsadené"}`}
              className={`h-10 rounded-xl border text-sm font-semibold tabular-nums transition-all ${
                active
                  ? "border-ink-900 bg-ink-900 text-cream-50 shadow-soft"
                  : s.available
                    ? "border-cream-200 bg-white text-ink-900 hover:border-sage-500 hover:bg-sage-50"
                    : "cursor-not-allowed border-transparent bg-cream-100/60 text-ink-300 line-through"
              }`}
            >
              {formatTimeLabel(s.time)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function EmptyHint({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex h-full min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-cream-300 bg-cream-50 px-6 py-10 text-center">
      <span className="grid size-10 place-items-center rounded-full bg-white text-ink-400 shadow-soft">{icon}</span>
      <p className="text-sm text-ink-500">{text}</p>
    </div>
  );
}

function SummaryRow({ label, value, placeholder }: { label: string; value: string | null; placeholder: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-ink-400">{label}</dt>
      <dd className={`text-right font-medium first-letter:uppercase ${value ? "text-cream-50" : "text-ink-500"}`}>{value ?? placeholder}</dd>
    </div>
  );
}
