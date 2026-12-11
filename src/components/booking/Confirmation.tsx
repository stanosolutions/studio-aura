"use client";

import Link from "next/link";
import { CalendarDays, CalendarPlus, Check, Clock, Mail, Plus, Sparkles } from "lucide-react";
import type { Booking } from "@/lib/types";
import { formatDuration, formatPrice, getService } from "@/lib/services";
import { formatDateLong, formatTimeLabel, minutesToTime, timeToMinutes } from "@/lib/schedule";

function buildIcs(b: Booking) {
  const service = getService(b.serviceId);
  const start = `${b.date.replace(/-/g, "")}T${b.time.replace(":", "")}00`;
  const endTime = minutesToTime(timeToMinutes(b.time) + service.duration);
  const end = `${b.date.replace(/-/g, "")}T${endTime.replace(":", "")}00`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Studio Aura//Demo//SK",
    "BEGIN:VEVENT",
    `UID:${b.id}@studio-aura.demo`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").split(".")[0]}Z`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${service.name} – Studio Aura`,
    `DESCRIPTION:Rezervácia ${b.id} (demo)`,
    "LOCATION:Studio Aura\\, Hlavná 12\\, Bratislava",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function Confirmation({ booking, onNew }: { booking: Booking; onNew: () => void }) {
  const service = getService(booking.serviceId);

  const downloadIcs = () => {
    const blob = new Blob([buildIcs(booking)], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `studio-aura-${booking.id}.ics`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="animate-fade-up mx-auto max-w-2xl" role="status" aria-live="polite">
      <div className="overflow-hidden rounded-3xl border border-cream-200 bg-white shadow-lift">
        <div className="relative bg-sage-800 px-6 pb-10 pt-10 text-center text-cream-50 sm:px-10">
          <div className="pointer-events-none absolute inset-0 opacity-25 [background:radial-gradient(circle_at_20%_0%,#a6bea8,transparent_45%),radial-gradient(circle_at_90%_100%,#e1d5c3,transparent_40%)]" />
          <div className="animate-pop relative mx-auto grid size-16 place-items-center rounded-full bg-cream-50 text-sage-800">
            <Check className="size-8" strokeWidth={2.5} aria-hidden="true" />
          </div>
          <h3 className="relative mt-5 font-display text-3xl font-medium tracking-tight sm:text-4xl">
            Rezervácia je prijatá
          </h3>
          <p className="relative mx-auto mt-2 max-w-md text-sm text-sage-100">
            Ďakujeme, {booking.name.split(" ")[0]}. Termín sme pre vás zablokovali a salón ho čoskoro potvrdí.
          </p>
          <p className="relative mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 font-mono text-sm tracking-wider ring-1 ring-white/20">
            Kód rezervácie: <strong className="font-semibold">{booking.id}</strong>
          </p>
        </div>

        <dl className="grid gap-px bg-cream-200 sm:grid-cols-2">
          {[
            { icon: <Sparkles className="size-4" />, label: "Služba", value: `${service.name} · ${formatDuration(service.duration)}` },
            { icon: <CalendarDays className="size-4" />, label: "Dátum", value: formatDateLong(booking.date) },
            { icon: <Clock className="size-4" />, label: "Čas", value: formatTimeLabel(booking.time) },
            { icon: <Mail className="size-4" />, label: "Kontakt", value: booking.email },
          ].map((row) => (
            <div key={row.label} className="bg-white px-6 py-4 sm:px-8">
              <dt className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink-400">
                {row.icon}
                {row.label}
              </dt>
              <dd className={`mt-1 break-words font-medium text-ink-900 ${row.label === "Dátum" ? "first-letter:uppercase" : ""}`}>
                {row.value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="flex items-center justify-between border-t border-cream-200 px-6 py-5 sm:px-8">
          <span className="text-sm text-ink-500">Platba v salóne</span>
          <span className="font-display text-2xl font-medium text-ink-900">{formatPrice(booking.price)}</span>
        </div>

        <div className="flex flex-col gap-2.5 border-t border-cream-200 bg-cream-50 px-6 py-5 sm:flex-row sm:px-8">
          <button
            type="button"
            onClick={onNew}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-ink-900 px-5 text-sm font-semibold text-cream-50 transition-colors hover:bg-sage-800"
          >
            <Plus className="size-4" aria-hidden="true" />
            Nová rezervácia
          </button>
          <button
            type="button"
            onClick={downloadIcs}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-cream-300 bg-white px-5 text-sm font-semibold text-ink-900 transition-colors hover:border-ink-300"
          >
            <CalendarPlus className="size-4" aria-hidden="true" />
            Pridať do kalendára
          </button>
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-ink-400">
        Demo: e-mail sa neodosiela. Rezerváciu nájdete v{" "}
        <Link href="/admin" className="font-medium text-sage-700 underline underline-offset-2 hover:text-sage-800">
          administrácii
        </Link>
        .
      </p>
    </div>
  );
}
