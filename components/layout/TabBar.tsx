"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccountControl } from "@/components/auth/AccountControl";
import { BackupControl } from "@/components/layout/BackupControl";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import {
  MoreIcon,
  NAV_ITEMS,
  PortfolioIcon,
  routeIndex,
  type NavItem,
} from "./navItems";

/**
 * Phone navigation (below `md`; §7.35). Replaces the old icon rail, which
 * showed only the numbers 00–09 and took a sixth of a 375px screen.
 *
 * iOS convention: a bottom tab bar for the top-level places you go most, and
 * "More" for the rest — here a sheet that also holds account, backup and
 * theme (the sidebar footer on desktop). The bar is a translucent material
 * the page scrolls under, padded clear of the home indicator.
 */

/** The four sections a phone gets one tap away; the rest live under More. */
const PRIMARY_HREFS = ["/", "/tracker", "/workspace", "/interview"];
const PRIMARY = PRIMARY_HREFS.map((h) => NAV_ITEMS.find((i) => i.href === h)!);
const SECONDARY = NAV_ITEMS.filter((i) => !PRIMARY_HREFS.includes(i.href));

/** iOS-style drawer curve — the `animate` skill's --ease-drawer. */
const EASE_DRAWER = "cubic-bezier(0.32, 0.72, 0, 1)";

export function TabBar() {
  const pathname = usePathname();
  // The sheet is open "on" the page it was opened from, so following a link
  // inside it closes it without an effect.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const moreOpen = openOn === pathname;
  const moreButton = useRef<HTMLButtonElement>(null);

  const current = NAV_ITEMS[routeIndex(pathname)];
  const inMore = current ? !PRIMARY_HREFS.includes(current.href) : false;

  return (
    <>
      <nav
        aria-label="Sections"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-edge bg-surface/80 pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] backdrop-blur-xl backdrop-saturate-150 md:hidden [@media(prefers-reduced-transparency:reduce)]:bg-surface [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none"
      >
        <ul className="mx-auto flex max-w-lg">
          {PRIMARY.map((item) => (
            <li key={item.href} className="flex-1">
              <TabLink item={item} active={current?.href === item.href} />
            </li>
          ))}
          <li className="flex-1">
            <button
              ref={moreButton}
              type="button"
              onClick={() => setOpenOn(pathname)}
              aria-haspopup="dialog"
              aria-expanded={moreOpen}
              className={`tab-item ${inMore ? "text-accent" : "text-ink-muted"}`}
            >
              {inMore && current ? <current.Icon /> : <MoreIcon />}
              <span>{inMore && current ? current.label : "More"}</span>
            </button>
          </li>
        </ul>
      </nav>

      <MoreSheet
        open={moreOpen}
        pathname={pathname}
        onClose={() => {
          setOpenOn(null);
          moreButton.current?.focus({ preventScroll: true });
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
      className={`tab-item ${active ? "text-accent" : "text-ink-muted"}`}
    >
      <item.Icon />
      <span>{item.label}</span>
    </Link>
  );
}

/* ── The More sheet ─────────────────────────────────────────────────────
   Slides up from the tab bar it was opened from, and back down the same way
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

function MoreSheet({
  open,
  pathname,
  onClose,
}: {
  open: boolean;
  pathname: string;
  onClose: () => void;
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
      className={`fixed inset-0 z-40 md:hidden ${open ? "" : "pointer-events-none"}`}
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
        aria-label="More sections"
        tabIndex={-1}
        className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto overscroll-contain rounded-t-2xl border-t border-edge-strong bg-panel pr-[env(safe-area-inset-right)] pb-[calc(1rem+env(safe-area-inset-bottom))] pl-[env(safe-area-inset-left)] shadow-[0_-24px_48px_-24px_rgba(0,0,0,0.6)] focus:outline-none"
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
            More sections
          </p>
        </div>

        <ul className="grid grid-cols-3 gap-2 px-4">
          {SECONDARY.map((item) => {
            const active = routeIndex(pathname) === NAV_ITEMS.indexOf(item);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`sheet-tile ${
                    active
                      ? "border-accent/50 bg-accent-dim text-accent-strong"
                      : "border-edge bg-surface text-ink"
                  }`}
                >
                  <item.Icon className={`size-6 ${active ? "" : "text-ink-muted"}`} />
                  <span className="text-xs font-medium">{item.label}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <div
              aria-disabled="true"
              title="A shareable page of selected work — not built yet"
              className="sheet-tile relative border-dashed border-edge text-ink-faint"
            >
              <span className="absolute top-1.5 right-2 font-mono text-[9px] uppercase tracking-widest">
                Soon
              </span>
              <PortfolioIcon className="size-6" />
              <span className="text-xs font-medium">Portfolio</span>
            </div>
          </li>
        </ul>

        <div className="mt-5 space-y-2 border-t border-edge px-4 pt-4">
          <p className="font-mono text-[10px] uppercase tracking-widest text-ink-faint">
            Account &amp; data
          </p>
          <AccountControl />
          <BackupControl />
          <ThemeToggle />
        </div>
      </div>
    </div>
  );
}
