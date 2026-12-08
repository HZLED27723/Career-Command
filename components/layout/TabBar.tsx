"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AccountControl } from "@/components/auth/AccountControl";
import { BackupControl } from "@/components/layout/BackupControl";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { ScrollFade } from "@/components/ui/ScrollFade";
import { BottomSheet } from "@/components/ui/BottomSheet";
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
        data-app-chrome
        aria-label="Sections"
        // Solid, not frosted: on the owner's iPhone the blur smeared a dark
        // band along the bottom edge. Pinned below the page by the iPhone
        // Home Screen shortfall (--sb-gap, layout.tsx) so it reaches the glass.
        // The after: block carries the bar's colour 160px further down: when a
        // launch measures no shortfall (seen 2026-12-03 after re-adding the
        // app) the bar still reads as touching the bottom, never floating
        // above a strip of page. Off-screen whenever the bar is already there.
        className="fixed inset-x-0 z-30 border-t border-edge bg-surface pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-40 after:bg-surface md:hidden"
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

/** Account, Data & backup and theme, in the shared bottom sheet. */
function AccountSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      label="Account and data"
      header={
        <p className="font-mono text-[10px] uppercase tracking-widest text-ink-faint">
          Account &amp; data
        </p>
      }
    >
      <div className="space-y-2 px-4 pb-2">
        <AccountControl />
        <BackupControl />
        <ThemeToggle />
      </div>
    </BottomSheet>
  );
}
