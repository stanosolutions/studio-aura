import Link from "next/link";

export function Logo({
  href = "/",
  suffix,
  tone = "dark",
}: {
  href?: string;
  suffix?: string;
  tone?: "dark" | "light";
}) {
  const light = tone === "light";
  return (
    <Link href={href} className="group flex items-center gap-2.5" aria-label="Studio Aura – domov">
      <span
        className={`relative grid size-9 place-items-center rounded-full transition-transform duration-300 group-hover:rotate-12 ${
          light ? "bg-cream-50 text-ink-900" : "bg-ink-900 text-cream-50"
        }`}
      >
        <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
          <circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
          <path
            d="M8 15.5c1.6-4.8 3-7 4-7s2.4 2.2 4 7"
            fill="none"
            stroke={light ? "#57775e" : "#a6bea8"}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="flex items-baseline gap-2">
        <span className={`whitespace-nowrap font-display text-xl font-medium tracking-tight ${light ? "text-cream-50" : "text-ink-900"}`}>
          Studio Aura
        </span>
        {suffix && (
          <span className="hidden text-xs font-semibold uppercase tracking-[0.18em] text-ink-400 sm:inline">{suffix}</span>
        )}
      </span>
    </Link>
  );
}
