"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { warmVaultCovers } from "@/lib/vaultWarmup";
import { warmIssuerLogos } from "@/lib/logoCache";
import { Badge } from "@/components/ui/Badge";
import { LogoTile, Wordmark } from "@/components/brand/Logo";
import { BackupControl } from "@/components/layout/BackupControl";
import { AccountControl } from "@/components/auth/AccountControl";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { NAV_ITEMS, routeIndex } from "./navItems";

/**
 * Wait this long after the last arrow press before opening the page, so
 * holding ↓ glides the highlight down the list without loading every page
 * on the way.
 */
const ARROW_SETTLE_MS = 160;

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  // The sidebar mounts once the app is ready (signed in and synced), which is
  // the right moment to get the Vault's covers ready in the background.
  useEffect(() => {
    warmVaultCovers();
    warmIssuerLogos();
  }, []);

  /* ── Keyboard: ↑/↓ (and Home/End) move between tabs ────────────────────
     Only while focus is in the nav (clicking a tab puts it there), so arrow
     keys still scroll pages everywhere else. The highlight moves at once;
     the route follows when the key is released for a moment. */
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const settle = useRef<number | undefined>(undefined);
  // An arrow-key pick that hasn't been navigated to yet, tied to the page it
  // was made on — once the route changes it's spent, with no effect needed.
  const [pending, setPending] = useState<{ index: number; from: string } | null>(null);
  const routeIdx = routeIndex(pathname);
  const shownIdx = pending && pending.from === pathname ? pending.index : routeIdx;

  useEffect(() => () => window.clearTimeout(settle.current), []);

  const onNavKeyDown = (e: React.KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const last = NAV_ITEMS.length - 1;
    const focused = linkRefs.current.findIndex((el) => el === document.activeElement);
    const from = focused >= 0 ? focused : Math.max(shownIdx, 0);
    let to: number;
    switch (e.key) {
      case "ArrowDown":
        to = Math.min(from + 1, last);
        break;
      case "ArrowUp":
        to = Math.max(from - 1, 0);
        break;
      case "Home":
        to = 0;
        break;
      case "End":
        to = last;
        break;
      default:
        return;
    }
    e.preventDefault(); // the nav column itself shouldn't scroll
    if (to === from && focused >= 0) return;
    linkRefs.current[to]?.focus({ preventScroll: true });
    setPending({ index: to, from: pathname });
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(
      () => router.push(NAV_ITEMS[to].href),
      ARROW_SETTLE_MS,
    );
  };

  /* ── Sliding highlight ─────────────────────────────────────────────────
     One indicator behind the links, moved with a transform, instead of each
     link toggling its own background — so changing tab glides. */
  const navRef = useRef<HTMLElement>(null);
  const [indicator, setIndicator] = useState<{ y: number; h: number } | null>(null);
  const [animate, setAnimate] = useState(false);

  useLayoutEffect(() => {
    const measure = () => {
      const el = linkRefs.current[shownIdx];
      setIndicator(el ? { y: el.offsetTop, h: el.offsetHeight } : null);
    };
    measure();
    const nav = navRef.current;
    if (!nav) return;
    // Sizes can change (fonts loading, zoom); re-measure without animating
    // the jump.
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    // Rows grow and shrink with the window (they share the column's height),
    // so watch the highlighted row too.
    const row = linkRefs.current[shownIdx];
    if (row) ro.observe(row);
    return () => ro.disconnect();
  }, [shownIdx]);

  // Enable the slide only after the first placement, so it doesn't sweep in
  // from the top on load.
  useEffect(() => {
    if (indicator && !animate) {
      const id = requestAnimationFrame(() => setAnimate(true));
      return () => cancelAnimationFrame(id);
    }
  }, [indicator, animate]);

  return (
    // Phones get the bottom tab bar instead (TabBar, §7.35).
    <aside data-app-chrome className="flex w-52 shrink-0 flex-col border-r border-edge bg-surface max-md:hidden">
      <div className="flex h-14 items-center gap-2.5 border-b border-edge px-4">
        <LogoTile className="size-8" home />
        <Wordmark className="text-[15px]" />
      </div>

      <nav
        ref={navRef}
        aria-label="Sections"
        onKeyDown={onNavKeyDown}
        // Rows share the column's height evenly (up to a cap) instead of
        // bunching at the top over a tall empty gap; short windows scroll.
        className="relative flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-2"
      >
        {indicator && (
          <span
            aria-hidden
            className={`pointer-events-none absolute inset-x-2 top-0 rounded-sm bg-raised shadow-[inset_2px_0_0_var(--color-accent)] ${
              animate
                ? "transition-[transform,height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                : ""
            }`}
            style={{
              height: indicator.h,
              transform: `translateY(${indicator.y}px)`,
            }}
          />
        )}

        {NAV_ITEMS.map((item, i) => {
          const active = i === shownIdx;
          return (
            <Link
              key={item.href}
              href={item.href}
              ref={(el) => {
                linkRefs.current[i] = el;
              }}
              aria-current={i === routeIdx ? "page" : undefined}
              onClick={(e) => {
                // Safari doesn't focus links on click; arrow keys need it.
                e.currentTarget.focus({ preventScroll: true });
                window.clearTimeout(settle.current);
                setPending(null);
              }}
              className={`relative flex max-h-16 min-h-9 flex-1 items-center gap-3 rounded-sm px-3 text-sm transition-colors duration-200 ${
                // The sliding highlight (with its Mint edge) marks the focused
                // tab, so its outline would only flicker along behind it.
                active
                  ? "text-ink focus-visible:outline-none"
                  : "text-ink-muted hover:bg-panel hover:text-ink"
              }`}
            >
              <span
                className={`font-mono text-[10px] transition-colors duration-200 ${
                  active ? "text-accent" : "text-ink-faint"
                }`}
              >
                {item.code}
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div
          className="flex max-h-16 min-h-9 flex-1 cursor-not-allowed items-center gap-3 rounded-sm px-3 text-sm text-ink-faint"
          title="A shareable page of selected work — not built yet"
        >
          <span className="font-mono text-[10px]">11</span>
          <span>Portfolio</span>
          <span className="ml-auto">
            <Badge tone="faint">Soon</Badge>
          </span>
        </div>
      </nav>

      <div className="space-y-2 border-t border-edge p-3">
        <AccountControl />
        <BackupControl />
        <ThemeToggle />
        <p className="px-1 font-mono text-[10px] uppercase tracking-widest text-ink-faint">
          v0.1
        </p>
      </div>
    </aside>
  );
}
