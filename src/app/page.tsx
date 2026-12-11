import Link from "next/link";
import { ArrowDown, CalendarCheck, Clock, Leaf, MapPin, Phone, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { Logo } from "@/components/Logo";
import { NextAvailable } from "@/components/NextAvailable";
import { ServiceIcon } from "@/components/ServiceIcon";
import { BookingWidget } from "@/components/booking/BookingWidget";
import { SERVICES, formatDuration, formatPrice } from "@/lib/services";
import { OPENING_HOURS_LABELS } from "@/lib/schedule";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 sm:px-8 md:pt-20 lg:grid-cols-[1.1fr_1fr] lg:pb-24">
            <div className="animate-fade-up">
              <p className="inline-flex items-center gap-2 rounded-full border border-sage-200 bg-sage-50 px-3.5 py-1.5 text-xs font-semibold text-sage-800">
                <Leaf className="size-3.5" aria-hidden="true" />
                Kaderníctvo · Bratislava – Staré Mesto
              </p>
              <h1 className="mt-6 font-display text-[2.75rem] font-normal leading-[1.02] tracking-tight text-ink-900 sm:text-6xl lg:text-7xl">
                Vlasy, ktoré <em className="font-light italic text-sage-700">pôsobia</em> ľahko.
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-ink-500">
                Strih, farba a styling v pokojnom štúdiu. Termín si rezervujete online za menej než minútu – bez
                telefonovania a bez registrácie.
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <a
                  href="#rezervacia"
                  className="inline-flex h-13 items-center justify-center gap-2 rounded-full bg-ink-900 px-7 text-[15px] font-semibold text-cream-50 shadow-lift transition-colors hover:bg-sage-800"
                >
                  <CalendarCheck className="size-4.5" aria-hidden="true" />
                  Rezervovať termín
                </a>
                <a
                  href="#sluzby"
                  className="inline-flex h-13 items-center justify-center gap-2 rounded-full border border-cream-300 bg-white px-7 text-[15px] font-semibold text-ink-900 transition-colors hover:border-ink-300"
                >
                  Cenník služieb
                  <ArrowDown className="size-4" aria-hidden="true" />
                </a>
              </div>
              <dl className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-cream-200 pt-6">
                {[
                  ["4", "služby"],
                  ["6", "dní v týždni"],
                  ["0 €", "za rezerváciu"],
                ].map(([v, l]) => (
                  <div key={l}>
                    <dt className="sr-only">{l}</dt>
                    <dd className="font-display text-3xl font-medium text-ink-900">{v}</dd>
                    <dd className="mt-0.5 text-sm text-ink-500">{l}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Visual */}
            <div className="relative mx-auto w-full max-w-md lg:max-w-none" aria-hidden="false">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[2.5rem] bg-sage-700 shadow-lift">
                <div className="absolute inset-0 [background:radial-gradient(120%_80%_at_80%_10%,#a6bea8_0%,transparent_55%),radial-gradient(90%_70%_at_0%_100%,#324638_0%,transparent_60%)]" />
                <svg viewBox="0 0 400 500" className="absolute inset-0 size-full" aria-hidden="true">
                  <g fill="none" stroke="#f7f2ea" strokeOpacity="0.28" strokeWidth="1.2">
                    {Array.from({ length: 9 }, (_, i) => (
                      <path
                        key={i}
                        d={`M ${-40 + i * 18} 520 C ${60 + i * 22} ${360 - i * 10}, ${120 + i * 6} ${220 - i * 14}, ${300 + i * 12} ${-20 + i * 4}`}
                      />
                    ))}
                  </g>
                  <circle cx="290" cy="130" r="70" fill="#f7f2ea" fillOpacity="0.08" />
                  <circle cx="290" cy="130" r="40" fill="#f7f2ea" fillOpacity="0.1" />
                </svg>
                <div className="absolute bottom-8 left-8 right-8 text-cream-50">
                  <p className="font-display text-3xl font-light italic leading-tight">„Menej je viac.“</p>
                  <p className="mt-2 text-sm text-sage-100">Prirodzené tvary, šetrné farby, čas len pre vás.</p>
                </div>
              </div>
              <div className="animate-fade-up absolute -left-4 top-10 rounded-2xl bg-white/95 p-4 shadow-lift ring-1 ring-cream-200 backdrop-blur sm:-left-10">
                <NextAvailable />
              </div>
              <div className="animate-fade-up absolute -right-3 bottom-28 hidden items-center gap-3 rounded-2xl bg-cream-50 p-4 shadow-lift ring-1 ring-cream-200 sm:flex sm:-right-8">
                <span className="grid size-10 place-items-center rounded-full bg-ink-900 text-cream-50">
                  <ShieldCheck className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-medium text-ink-400">Okamžité potvrdenie</p>
                  <p className="font-semibold text-ink-900">Bez registrácie</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Services */}
        <section id="sluzby" className="border-y border-cream-200 bg-white">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-700">Služby a cenník</p>
                <h2 className="mt-3 font-display text-4xl font-normal tracking-tight text-ink-900 sm:text-5xl">
                  Jednoduchý cenník.
                </h2>
              </div>
              <p className="max-w-sm text-ink-500">
                Ceny sú konečné a zahŕňajú konzultáciu aj umytie vlasov. Platí sa až po návšteve v salóne.
              </p>
            </div>
            <ul className="mt-12 grid gap-px overflow-hidden rounded-3xl border border-cream-200 bg-cream-200 sm:grid-cols-2 lg:grid-cols-4">
              {SERVICES.map((s, i) => (
                <li key={s.id} className="group flex flex-col bg-white p-7 transition-colors hover:bg-cream-50">
                  <div className="flex items-center justify-between">
                    <span className="grid size-12 place-items-center rounded-2xl bg-cream-100 text-ink-700 transition-colors group-hover:bg-sage-100 group-hover:text-sage-800">
                      <ServiceIcon id={s.id} className="size-5.5" strokeWidth={1.6} />
                    </span>
                    <span className="font-mono text-xs text-ink-300">0{i + 1}</span>
                  </div>
                  <h3 className="mt-8 text-lg font-semibold text-ink-900">{s.name}</h3>
                  <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-500">{s.description}</p>
                  <div className="mt-6 flex items-end justify-between border-t border-cream-200 pt-4">
                    <span className="inline-flex items-center gap-1.5 text-sm text-ink-500">
                      <Clock className="size-3.5" aria-hidden="true" />
                      {formatDuration(s.duration)}
                    </span>
                    <span className="font-display text-3xl font-medium text-ink-900">{formatPrice(s.price)}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Booking */}
        <section id="rezervacia" className="bg-cream-100/60">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
            <div className="mb-10 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-700">Online rezervácia</p>
              <h2 className="mt-3 font-display text-4xl font-normal tracking-tight text-ink-900 sm:text-5xl">
                Rezervujte si svoj termín.
              </h2>
              <p className="mt-4 text-ink-500">
                Vyberte službu, deň a čas. Obsadené termíny nie je možné zvoliť, takže nikdy nedôjde k dvojitej
                rezervácii.
              </p>
            </div>
            <BookingWidget />
          </div>
        </section>

        {/* Contact */}
        <section id="kontakt" className="bg-ink-900 text-cream-100">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 sm:px-8 md:grid-cols-3">
            <div>
              <h2 className="font-display text-4xl font-normal tracking-tight text-cream-50">Navštívte nás.</h2>
              <p className="mt-4 max-w-xs text-ink-300">Štúdio nájdete pár krokov od centra, s parkovaním v dvore.</p>
            </div>
            <div className="space-y-5">
              <p className="flex items-start gap-3">
                <MapPin className="mt-0.5 size-5 shrink-0 text-sage-300" aria-hidden="true" />
                <span>
                  Hlavná 12
                  <br />
                  811 01 Bratislava
                  <span className="block text-sm text-ink-400">(fiktívna adresa)</span>
                </span>
              </p>
              <p className="flex items-start gap-3">
                <Phone className="mt-0.5 size-5 shrink-0 text-sage-300" aria-hidden="true" />
                <span>
                  +421 900 000 000
                  <span className="block text-sm text-ink-400">(ukážkové číslo)</span>
                </span>
              </p>
            </div>
            <div>
              <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-sage-300">Otváracie hodiny</p>
              <dl className="space-y-2.5 text-sm">
                {OPENING_HOURS_LABELS.map((r) => (
                  <div key={r.days} className="flex justify-between gap-4 border-b border-white/10 pb-2.5">
                    <dt className="text-ink-300">{r.days}</dt>
                    <dd className="font-medium tabular-nums text-cream-50">{r.hours}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-ink-950 text-ink-400">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-8 text-sm sm:flex-row sm:items-center sm:px-8">
          <Logo tone="light" />
          <p>Demo projekt do portfólia · fiktívne kaderníctvo · údaje sa ukladajú iba v prehliadači.</p>
          <Link href="/admin" className="font-medium text-cream-100 hover:text-sage-300">
            Administrácia (demo) →
          </Link>
        </div>
      </footer>
    </>
  );
}
