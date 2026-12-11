"use client";

import { useEffect, useRef } from "react";
import { AlertTriangle, CheckCircle2, X, XCircle } from "lucide-react";
import type { BookingStatus } from "@/lib/types";

export const STATUS_META: Record<BookingStatus, { label: string; className: string; dot: string }> = {
  pending: { label: "Čaká", className: "bg-amber-50 text-amber-800 ring-amber-200", dot: "bg-amber-500" },
  confirmed: { label: "Potvrdená", className: "bg-sage-50 text-sage-800 ring-sage-200", dot: "bg-sage-600" },
  cancelled: { label: "Zrušená", className: "bg-cream-100 text-ink-500 ring-cream-300", dot: "bg-ink-300" },
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  const m = STATUS_META[status];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${m.className}`}>
      <span className={`size-1.5 rounded-full ${m.dot}`} aria-hidden="true" />
      {m.label}
    </span>
  );
}

export interface Toast {
  id: number;
  kind: "success" | "error";
  text: string;
}

export function Toasts({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-fade-up pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl bg-ink-900 px-4 py-3.5 text-sm text-cream-50 shadow-lift"
          role={t.kind === "error" ? "alert" : "status"}
        >
          {t.kind === "success" ? (
            <CheckCircle2 className="mt-0.5 size-4.5 shrink-0 text-sage-300" aria-hidden="true" />
          ) : (
            <XCircle className="mt-0.5 size-4.5 shrink-0 text-red-300" aria-hidden="true" />
          )}
          <span className="flex-1">{t.text}</span>
          <button type="button" onClick={() => onDismiss(t.id)} className="text-ink-400 hover:text-cream-50" aria-label="Zavrieť">
            <X className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center">
      <div className="absolute inset-0 bg-ink-950/40 backdrop-blur-sm" onClick={onCancel} aria-hidden="true" />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-desc"
        className="animate-fade-up relative w-full max-w-md rounded-3xl bg-white p-6 shadow-lift"
      >
        <div className="flex gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h2 id="confirm-title" className="font-display text-xl font-medium text-ink-900">
              {title}
            </h2>
            <div id="confirm-desc" className="mt-1.5 text-sm text-ink-500">
              {description}
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            className="h-11 rounded-full border border-cream-300 px-5 text-sm font-semibold text-ink-900 hover:border-ink-300"
          >
            Späť
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-11 rounded-full bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
