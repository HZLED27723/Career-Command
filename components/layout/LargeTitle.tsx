"use client";

import { usePathname } from "next/navigation";
import { titleFor } from "./TopBar";

/**
 * Phones: the iOS large title (§7.36). The page's name sits big at the top of
 * the content; once it scrolls away, the top bar fades the small title in
 * (AppShell watches `[data-page-title]`). Pages that already open with their
 * own big heading (the Dashboard's greeting, Examples, Certifications,
 * Courses, Companies) mark that heading instead, so it's never said twice.
 */
export function LargeTitle() {
  const pathname = usePathname();
  const entry = titleFor(pathname);
  if (entry.ownHeading) return null;
  return (
    <div data-page-title className="relative px-5 pt-5 md:hidden">
      <h2 className="text-[28px] leading-tight font-bold tracking-[-0.02em]">
        {entry.title}
      </h2>
      <p className="mt-1 text-sm text-ink-muted">{entry.blurb}</p>
    </div>
  );
}
