"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, X, LayoutDashboard } from "lucide-react";
import { Logo } from "./Logo";

const NAV = [
  { href: "#sluzby", label: "Služby" },
  { href: "#rezervacia", label: "Rezervácia" },
  { href: "#kontakt", label: "Kontakt" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-cream-200/80 bg-cream-50/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Logo />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Hlavná navigácia">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-full px-4 py-2 text-sm font-medium text-ink-700 transition-colors hover:bg-cream-100 hover:text-ink-900"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium text-ink-500 transition-colors hover:text-ink-900"
          >
            <LayoutDashboard className="size-4" aria-hidden="true" />
            Admin
            <span className="rounded bg-sage-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-sage-700">
              DEMO
            </span>
          </Link>
          <a
            href="#rezervacia"
            className="rounded-full bg-ink-900 px-5 py-2.5 text-sm font-semibold text-cream-50 transition-colors hover:bg-sage-800"
          >
            Rezervovať termín
          </a>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="grid size-10 place-items-center rounded-full text-ink-900 transition-colors hover:bg-cream-100 md:hidden"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? "Zavrieť menu" : "Otvoriť menu"}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <nav
          id="mobile-nav"
          className="animate-fade-up border-t border-cream-200 bg-cream-50 px-5 pb-5 pt-2 md:hidden"
          aria-label="Mobilná navigácia"
        >
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className="block border-b border-cream-200 py-3.5 text-base font-medium text-ink-900"
            >
              {item.label}
            </a>
          ))}
          <Link
            href="/admin"
            className="flex items-center gap-2 border-b border-cream-200 py-3.5 text-base font-medium text-ink-700"
          >
            Administrácia
            <span className="rounded bg-sage-100 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-sage-700">
              DEMO
            </span>
          </Link>
          <a
            href="#rezervacia"
            onClick={() => setOpen(false)}
            className="mt-4 block rounded-full bg-ink-900 py-3 text-center text-sm font-semibold text-cream-50"
          >
            Rezervovať termín
          </a>
        </nav>
      )}
    </header>
  );
}
