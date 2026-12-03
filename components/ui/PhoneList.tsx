"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ScrollFade } from "./ScrollFade";

/**
 * The one phone page layout (§7.41, from the ScreenBench rules): a large
 * title with a count line and a round +, filter chips, then grouped lists of
 * plain rows. Skills (§7.40) was the first page built this way; these are
 * its pieces, shared so every page reads the same.
 *
 * Everything here is for phones (below `md`); pages keep their desktop
 * layouts. Colours and type come from the app's tokens only.
 */

/** Large title + count line + optional round + (the page's add action). */
export function PhoneTitle({
  title,
  sub,
  onAdd,
  addLabel = "Add",
  action,
}: {
  title: string;
  sub?: ReactNode;
  onAdd?: () => void;
  /** Accessible name of the + button. */
  addLabel?: string;
  /** Replaces the + with something else (a menu button, say). */
  action?: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 md:hidden">
      <div className="min-w-0">
        <h2 data-page-title className="text-[28px] leading-tight font-bold tracking-[-0.02em]">
          {title}
        </h2>
        {sub && <p className="mt-1 text-sm text-ink-muted">{sub}</p>}
      </div>
      {action ??
        (onAdd && (
          <button
            onClick={onAdd}
            aria-label={addLabel}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-dim text-accent-strong transition-colors active:bg-accent active:text-bg"
          >
            <PlusIcon />
          </button>
        ))}
    </div>
  );
}

export function PlusIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`${className} fill-none stroke-current`} strokeWidth={2.25} strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function Chevron() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4 shrink-0 fill-none stroke-ink-faint" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

/** A scrolling row of filter chips; the selected one is solid Mint. */
export function ChipRow<T extends string>({
  options,
  value,
  onChange,
  className = "",
  label,
}: {
  options: { value: T; label: string; count?: number; dot?: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
  label: string;
}) {
  return (
    <ScrollFade className={`flex gap-1.5 ${className}`}>
      <div role="group" aria-label={label} className="contents">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={o.value}
              onClick={() => onChange(o.value)}
              aria-pressed={on}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm whitespace-nowrap transition-colors ${
                on
                  ? "border-accent bg-accent font-medium text-bg"
                  : "border-edge bg-surface text-ink-muted"
              }`}
            >
              {o.dot && !on && <span className={`size-1.5 rounded-full ${o.dot}`} />}
              {o.label}
              {o.count !== undefined && (
                <span className={`font-mono text-xs ${on ? "text-bg/70" : "text-ink-faint"}`}>
                  {o.count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </ScrollFade>
  );
}

/** An uppercase group label with a count or link, then the rows in one panel. */
export function ListSection({
  label,
  trail,
  children,
  className = "mt-5",
}: {
  label: ReactNode;
  trail?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={className}>
      <div className="flex items-baseline justify-between px-1 pb-1.5 text-xs tracking-wide text-ink-faint uppercase">
        <span>{label}</span>
        {trail !== undefined && <span className="font-mono normal-case">{trail}</span>}
      </div>
      <div className="overflow-hidden rounded-xl border border-edge bg-surface">
        <ul className="divide-y divide-edge">{children}</ul>
      </div>
    </section>
  );
}

/** One row: lead · title + subtitle · trail · chevron. A link or a button. */
export function ListRow({
  lead,
  title,
  sub,
  trail,
  href,
  onClick,
  chevron = true,
}: {
  lead?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  trail?: ReactNode;
  href?: string;
  onClick?: () => void;
  chevron?: boolean;
}) {
  const body = (
    <>
      {lead}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px]">{title}</span>
        {sub && <span className="mt-0.5 block truncate text-xs text-ink-muted">{sub}</span>}
      </span>
      {trail}
      {chevron && <Chevron />}
    </>
  );
  const cls =
    "flex w-full min-h-14 items-center gap-3 px-3.5 py-2.5 text-left transition-colors active:bg-raised";
  return (
    <li>
      {href ? (
        <Link href={href} className={cls}>
          {body}
        </Link>
      ) : (
        <button type="button" onClick={onClick} className={cls}>
          {body}
        </button>
      )}
    </li>
  );
}
