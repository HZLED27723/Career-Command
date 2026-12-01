"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccountControl } from "@/components/auth/AccountControl";
import { BackupControl } from "@/components/layout/BackupControl";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { ScrollFade } from "@/components/ui/ScrollFade";
import { AccountIcon, NAV_ITEMS, routeIndex, type NavItem } from "./navItems";

/**
 * Phone navigation (below `md`; §7.35, §7.39). Every section is in the bar
 * — owner's pick (2026-12-02) over a four-tabs-plus-More bar, which hid five
 * of nine sections. The bar scrolls sideways: each tab is the same width so
 * the icons sit evenly spaced, about five show at once with the next one half
 * in view (and an edge fade) to say there's more, swipes snap to a tab, and
 * the bar scrolls itself so the page you're on is always in view.
 *
 * The last tab, Account, opens a sheet with account, backup and theme (the
 * sidebar footer on desktop). Solid bar, padded clear of the home indicator.
 */

/** iOS-style drawer curve — the `animate` skill's --ease-drawer. */
const EASE_DRAWER = "cubic-bezier(0.32, 0.72, 0, 1)";

export function TabBar() {
  const pathname = usePathname();
  // The sheet is open "on" the page it was opened from, so changing page
  // closes it without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const accountOpen = openOn === pathname;
  const accountButton = useRef<HTMLButtonElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const placed = useRef(false);

  const currentIdx = routeIndex(pathname);

  // Keep the current tab in view, centred where the row allows. Instant on
  // first load, a glide after that.
  useLayoutEffect(() => {
    const row = scroller.current;
    const el = row?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!row || !el) return;
    const left = el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2;
    row.scrollTo({ left, behavior: placed.current ? "smooth" : "instant" });
    placed.current = true;
  }, [currentIdx]);

  return (
    <>
      <nav
        aria-label="Sections"
        // Solid, not frosted: on the owner's iPhone the blur smeared a dark
        // band along the bottom edge. Pinned below the page by the iPhone
        // Home Screen shortfall (--sb-gap, layout.tsx) so it reaches the glass.
        className="fixed inset-x-0 z-30 border-t border-edge bg-surface pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] md:hidden"
        style={{ bottom: "calc(0px - var(--sb-gap))" }}
      >
        <ScrollFade
          scrollRef={scroller}
          fade={36}
          className="flex snap-x snap-mandatory scroll-px-1 px-1"
        >
          {NAV_ITEMS.map((item, i) => (
            <TabLink key={item.href} item={item} active={i === currentIdx} />
          ))}
          <button
            ref={accountButton}
            type="button"
            onClick={() => setOpenOn(pathname)}
            aria-haspopup="dialog"
            aria-expanded={accountOpen}
            className={`tab-item tab-scroll ${accountOpen ? "text-accent" : "text-ink-muted"}`}
          >
            <AccountIcon />
            <span>Account</span>
          </button>
        </ScrollFade>
      </nav>

      <AccountSheet
        open={accountOpen}
        onClose={() => {
          setOpenOn(null);
          accountButton.current?.focus({ preventScroll: true });
        }}
      />
    </>
  );
}

function TabLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`tab-item tab-scroll ${active ? "text-accent" : "text-ink-muted"}`}
    >
      <item.Icon />
      <span className="max-w-full truncate px-0.5">{item.short ?? item.label}</span>
    </Link>
  );
}

/* ── The Account sheet ──────────────────────────────────────────────────
   Account, Data & backup and theme. Slides up from the tab bar it was opened from, and back down the same way
   (enter and exit along one path). Drag the top of it down to dismiss: it
   follows the finger 1:1, and on release the flick's momentum is projected
   forward to decide between closing and settling back (Apple's projection,
   from the apple-design skill). Escape and the scrim close it too. */

/** Where a flick would come to rest, px (apple-design §6). */
const project = (velocityPxPerS: number, rate = 0.998) =>
  ((velocityPxPerS / 1000) * rate) / (1 - rate);

/** Soft resistance when dragged the wrong way (apple-design §9). */
const rubberband = (overshoot: number, dimension: number, c = 0.55) =>
  (overshoot * dimension * c) / (dimension + c * Math.abs(overshoot));

function AccountSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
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

  const translate =
    drag !== null ? `0 ${drag}px` : open ? "none" : "0 100%";

  return (
    <div
      className={`fixed inset-x-0 top-0 z-40 md:hidden ${open ? "" : "pointer-events-none"}`}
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
        aria-label="Account and data"
        tabIndex={-1}
        // The shadow only while it's showing: closed, it sat just below the
        // screen and its glow bled up over the tab bar.
        className={`absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-edge-strong bg-panel pr-[env(safe-area-inset-right)] pb-[calc(1rem+env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] focus:outline-none ${
          open || drag !== null ? "shadow-[0_-24px_48px_-24px_rgba(0,0,0,0.6)]" : ""
        }`}
        style={{
          // `none` at rest, not 0: a transformed ancestor would trap the
          // Data & backup dialog (position: fixed) inside the sheet.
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
          <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-ink-faint">
            Account &amp; data
          </p>
        </div>

        <div className="space-y-2 px-4 pb-2">
          <AccountControl />
          <BackupControl />
          <ThemeToggle />
        </div>
      </div>
    </div>
  );
}
