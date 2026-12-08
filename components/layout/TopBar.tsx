"use client";

import { usePathname } from "next/navigation";
import { LogoTile } from "@/components/brand/Logo";
import { ThemeToggle } from "./ThemeToggle";

/**
 * Page heading. The second line says what the page is FOR, in the user's
 * terms — it used to carry build-oriented labels ("Module Launcher",
 * "Two-Way Career CRM", "Categorised Q&A Dropdowns") that describe how the
 * thing was built rather than what it does for the person reading it.
 */
type TitleEntry = {
  title: string;
  blurb: string;
  /** The page opens with its own big heading (marked data-page-title), so
   *  phones show no LargeTitle above it. */
  ownHeading?: boolean;
  /** The phone's large title, when it differs (§7.41); the collapsed top
   *  bar uses it too, so the two always say the same thing. */
  phoneTitle?: string;
};

const TITLES: Record<string, TitleEntry> = {
  "/": { title: "Dashboard", blurb: "What needs your attention", ownHeading: true },
  "/workspace": {
    title: "Document Vault",
    blurb: "Your resumes and cover letters, ready to send",
  },
  "/companies": {
    title: "Companies",
    blurb: "What you know about each employer",
    ownHeading: true,
  },
  "/tracker": {
    title: "Applications",
    blurb: "Every application and where it stands",
    ownHeading: true,
    phoneTitle: "Tracker",
  },
  "/interview": {
    title: "Interview Prep",
    blurb: "Practise your answers before the day",
    ownHeading: true,
    phoneTitle: "Interview prep",
  },
  "/examples": {
    title: "Examples",
    blurb: "Things you've done, ready to reuse in an answer",
    ownHeading: true,
  },
  "/certifications": {
    title: "Certifications",
    blurb: "Your credentials and the proof behind them",
    ownHeading: true,
    phoneTitle: "Certificates",
  },
  "/skills": {
    title: "Skills",
    blurb: "What you can do, and what you're building next",
    ownHeading: true,
  },
  "/courses": {
    title: "Courses",
    blurb: "What you're learning and what's queued up",
    ownHeading: true,
  },
  "/practice": {
    title: "Practice",
    blurb: "A little every day, kept honest by a calendar",
    ownHeading: true,
  },
  "/watchlist": {
    title: "Watchlist",
    blurb: "Postings you're keeping an eye on, opening soon or not",
    ownHeading: true,
  },
};

export const titleFor = (pathname: string): TitleEntry =>
  TITLES[pathname] ?? TITLES["/"];

/**
 * `collapsed`: the page's large title has scrolled out of view. On phones the
 * small title only fades in then (iOS large-title behaviour, §7.36); desktop
 * always shows it.
 */
export function TopBar({ collapsed = true }: { collapsed?: boolean }) {
  const pathname = usePathname();
  const entry = titleFor(pathname);

  return (
    // Padded clear of the notch / status bar: the installed app uses a
    // translucent status bar (appleWebApp in layout.tsx), so without this the
    // title sat under the clock.
    <header data-app-chrome className="flex shrink-0 items-center justify-between border-b border-edge bg-surface pt-[env(safe-area-inset-top)] pr-[max(1.25rem,env(safe-area-inset-right))] pl-[max(1.25rem,env(safe-area-inset-left))]">
      <div className="flex h-14 items-center gap-3 max-md:h-12 max-md:gap-2.5">
        {/* The sidebar carries the logo on desktop; phones have no sidebar. */}
        <LogoTile className="size-7 md:hidden" home />
        <h1
          className={`text-sm font-semibold tracking-tight transition-opacity duration-200 max-md:text-base ${
            collapsed ? "" : "max-md:opacity-0"
          }`}
        >
          {entry.phoneTitle ? (
            <>
              <span className="max-md:hidden">{entry.title}</span>
              <span className="md:hidden">{entry.phoneTitle}</span>
            </>
          ) : (
            entry.title
          )}
        </h1>
        {/* Phones show the blurb under the large title instead. */}
        <p className="text-[11px] text-ink-muted max-md:hidden">
          {entry.blurb}
        </p>
      </div>
      {/* Light / dark, as a symbol, top right (owner's ask, 2026-12-03). */}
      <ThemeToggle variant="icon" />
    </header>
  );
}
