"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

/**
 * The app's phone bottom sheet (§7.35, §7.41): the tab bar's Account sheet
 * and the Skills editor.
 *
 * Slides up from the bottom and back down the same way (enter and exit along
 * one path). Drag the top of it down to dismiss: it follows the finger 1:1,
 * and on release the flick's momentum is projected forward to decide between
 * closing and settling back (Apple's projection, from the apple-design
 * skill). Escape, the scrim, and a tap on the handle close it too. Sits
 * `--sb-gap` lower so it reaches the glass on an installed iPhone app.
 */

/** iOS-style drawer curve — the `animate` skill's --ease-drawer. */
const EASE_DRAWER = "cubic-bezier(0.32, 0.72, 0, 1)";

/** Where a flick would come to rest, px (apple-design §6). */
const project = (velocityPxPerS: number, rate = 0.998) =>
  ((velocityPxPerS / 1000) * rate) / (1 - rate);

/** Soft resistance when dragged the wrong way (apple-design §9). */
const rubberband = (overshoot: number, dimension: number, c = 0.55) =>
  (overshoot * dimension * c) / (dimension + c * Math.abs(overshoot));

export function BottomSheet({
  open,
  onClose,
  label,
  header,
  children,
  hideFrom = "md:hidden",
}: {
  open: boolean;
  onClose: () => void;
  /** Accessible name of the dialog. */
  label: string;
  /** Shown under the drag handle, in the part you can drag. */
  header?: ReactNode;
  children: ReactNode;
  /** The breakpoint class that hides the sheet where another layout takes over. */
  hideFrom?: "md:hidden" | "lg:hidden";
}) {
  const sheet = useRef<HTMLDivElement>(null);
  /** Live drag offset in px while a finger is on the handle, else null. */
  const [drag, setDrag] = useState<number | null>(null);
  const track = useRef<{ startY: number; history: { y: number; t: number }[] } | null>(null);

  // onClose is a fresh function every render; read it through a ref so the
  // effect below runs once per open, not on every render (which would keep
  // pulling focus back to the sheet).
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    sheet.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    // Let buttons and fields in the header work as normal.
    if ((e.target as HTMLElement).closest("button, input, select, textarea, a")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    track.current = { startY: e.clientY, history: [{ y: e.clientY, t: e.timeStamp }] };
    setDrag(0);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const t = track.current;
    if (!t) return;
    const dy = e.clientY - t.startY;
    t.history.push({ y: e.clientY, t: e.timeStamp });
    if (t.history.length > 5) t.history.shift();
    const h = sheet.current?.offsetHeight ?? 400;
    setDrag(dy >= 0 ? dy : rubberband(dy, h));
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const t = track.current;
    track.current = null;
    if (!t) return;
    const dy = Math.max(0, e.clientY - t.startY);
    const first = t.history[0];
    const dt = e.timeStamp - first.t;
    const velocity = dt > 0 ? ((e.clientY - first.y) / dt) * 1000 : 0;
    const h = sheet.current?.offsetHeight ?? 400;
    setDrag(null);
    // A tap on the handle (no movement) closes too, like the scrim.
    if (dy < 4 && Math.abs(velocity) < 50) return onClose();
    if (dy + project(velocity) > h * 0.35) onClose();
  };

  const translate = drag !== null ? `0 ${drag}px` : open ? "none" : "0 100%";

  return (
    <div
      className={`fixed inset-x-0 top-0 z-40 ${hideFrom} ${open ? "" : "pointer-events-none"}`}
      style={{ bottom: "calc(0px - var(--sb-gap))" }}
      inert={!open}
    >
      <div
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 bg-black/55 transition-opacity duration-300"
        style={{ opacity: open ? 1 : 0 }}
      />
      <div
        ref={sheet}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        // The shadow only while it's showing: closed, it sat just below the
        // screen and its glow bled up over the tab bar.
        className={`absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-edge-strong bg-panel pr-[env(safe-area-inset-right)] pb-[calc(1rem+env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] focus:outline-none ${
          open || drag !== null ? "shadow-[0_-24px_48px_-24px_rgba(0,0,0,0.6)]" : ""
        }`}
        style={{
          // `none` at rest, not 0: a transformed ancestor would trap a
          // position: fixed dialog (Data & backup) inside the sheet.
          translate,
          transition: drag !== null ? "none" : `translate 480ms ${EASE_DRAWER}`,
        }}
      >
        <div
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            track.current = null;
            setDrag(null);
          }}
          className="sticky top-0 z-10 cursor-grab touch-none bg-panel px-5 pt-2.5 pb-3 select-none active:cursor-grabbing"
        >
          <span aria-hidden className="mx-auto block h-1 w-9 rounded-full bg-edge-strong" />
          {header && <div className="mt-3">{header}</div>}
        </div>
        {children}
      </div>
    </div>
  );
}
