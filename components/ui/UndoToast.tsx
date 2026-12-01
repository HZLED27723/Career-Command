"use client";

import { useEffect, useRef, useState } from "react";
import { useUndo } from "@/lib/undo";

/** Long enough to notice a slip and reach the button, not long enough to nag. */
const VISIBLE_MS = 7000;

/**
 * The one toast the app shows: "… deleted · Undo" (§7.36). Sits above the
 * phone tab bar, bottom-right on desktop. The timer pauses while the pointer
 * or focus is on it, so reaching for Undo never races the clock.
 */
export function UndoToastHost() {
  const toast = useUndo((s) => s.toast);
  const dismiss = useUndo((s) => s.dismiss);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!toast || paused) return;
    timer.current = window.setTimeout(() => dismiss(toast.id), VISIBLE_MS);
    return () => window.clearTimeout(timer.current);
  }, [toast, paused, dismiss]);

  if (!toast) return null;

  const undo = async () => {
    setBusy(true);
    try {
      await toast.undo();
    } finally {
      setBusy(false);
      dismiss(toast.id);
    }
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-[45] flex justify-center px-3 max-md:bottom-[calc(4rem+env(safe-area-inset-bottom)-var(--sb-gap))] md:right-5 md:bottom-5 md:left-auto md:justify-end"
    >
      <div
        key={toast.id}
        role="status"
        aria-live="polite"
        onPointerEnter={() => setPaused(true)}
        onPointerLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        className="pointer-events-auto flex w-full max-w-sm animate-fade-up items-center gap-3 rounded-lg border border-edge-strong bg-raised py-1.5 pr-1.5 pl-4 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.8)]"
      >
        <p className="min-w-0 flex-1 truncate text-sm text-ink">{toast.message}</p>
        <button
          type="button"
          onClick={() => void undo()}
          disabled={busy}
          className="min-h-9 shrink-0 rounded-sm px-3 text-sm font-semibold text-accent transition-colors hover:bg-accent-dim disabled:opacity-50"
        >
          Undo
        </button>
        <button
          type="button"
          onClick={() => dismiss(toast.id)}
          aria-label="Dismiss"
          className="grid size-9 shrink-0 place-items-center rounded-sm text-ink-faint transition-colors hover:text-ink"
        >
          <svg viewBox="0 0 24 24" aria-hidden className="size-4 fill-none stroke-current" strokeWidth={2} strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>
    </div>
  );
}
