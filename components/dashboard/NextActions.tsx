"use client";

import { useState } from "react";
import Link from "next/link";
import { describeWhen, type ActionKind, type NextAction } from "@/lib/actions";
import { CalendarExportButton } from "@/components/calendar/AddToCalendar";

/**
 * The top of the dashboard: what needs doing, soonest first.
 *
 * Overdue is distinguished from upcoming in words ("3 days overdue") as well as
 * colour, and every row links to the record it came from — the point is to get
 * from "something is due" to the thing itself in one click.
 */

/** Rows shown before "Show N more". */
const VISIBLE = 3;

const KIND_META: Record<ActionKind, { label: string; dot: string }> = {
  opens: { label: "Opens", dot: "bg-accent" },
  deadline: { label: "Deadline", dot: "bg-danger" },
  interview: { label: "Interview", dot: "bg-warn" },
  "follow-up": { label: "Follow up", dot: "bg-info" },
  learning: { label: "Learning", dot: "bg-accent" },
};

export function NextActions({
  actions,
  hasAnyRecords,
}: {
  actions: NextAction[];
  hasAnyRecords: boolean;
}) {
  // Anything more than a fortnight out isn't "next" — it's just a date.
  const soon = actions.filter((a) => a.daysAway <= 14);
  const later = actions.length - soon.length;
  // The dashboard fits one screen (§7.54): the first three, the rest on request.
  const [all, setAll] = useState(false);
  const shown = all ? soon : soon.slice(0, VISIBLE);
  const hidden = soon.length - shown.length;

  // Nothing due: say nothing (owner's call — an empty box at the top of the
  // dashboard was noise). It reappears as soon as something falls due.
  if (soon.length === 0 && hasAnyRecords) return null;

  if (soon.length === 0) {
    return (
      <section
        aria-labelledby="next-actions-heading"
        className="mb-6 rounded-lg border border-edge bg-surface p-5"
      >
        <h3
          id="next-actions-heading"
          className="font-mono text-[10px] uppercase tracking-widest text-accent"
        >
          What needs doing
        </h3>
        <p className="mt-2 text-sm text-ink">Nothing tracked yet.</p>
        <p className="mt-1 max-w-md text-xs leading-relaxed text-ink-muted">
          Save one role you&apos;re considering — that&apos;s enough for this
          to start telling you what&apos;s next.{" "}
          <Link
            href="/tracker"
            className="font-medium text-accent hover:text-accent-strong"
          >
            Add an application →
          </Link>
        </p>
      </section>
    );
  }

  return (
    <section
      aria-labelledby="next-actions-heading"
      className="mb-6 rounded-lg border border-edge-strong bg-surface p-5 lg:mb-4 lg:p-4"
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3
          id="next-actions-heading"
          className="font-mono text-[10px] uppercase tracking-widest text-accent"
        >
          What needs doing
        </h3>
        <div className="flex items-center gap-3">
          <p className="text-[11px] text-ink-faint">
            next two weeks
            {later > 0 && ` · ${later} further out`}
          </p>
          <CalendarExportButton actions={actions} />
        </div>
      </div>

      <ul className="space-y-1.5">
        {shown.map((a) => {
          const meta = KIND_META[a.kind];
          const when = describeWhen(a);
          const isOverdue = a.daysAway < 0;
          return (
            <li key={a.id}>
              <Link
                href={a.href}
                className={`flex items-start gap-3 rounded-sm border px-3 py-2.5 transition-colors max-md:min-h-11 lg:py-2 ${
                  isOverdue
                    ? "border-danger/40 bg-danger/5 hover:border-danger"
                    : "border-edge bg-panel hover:border-accent-dim hover:bg-raised"
                }`}
              >
                <span
                  aria-hidden
                  className={`mt-1.5 size-1.5 shrink-0 rounded-full ${meta.dot}`}
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-xs font-semibold">{a.title}</span>
                    <span className="truncate text-[11px] text-ink-muted">
                      {a.subtitle}
                    </span>
                  </span>
                  {a.note && (
                    <span className="mt-0.5 block truncate text-[11px] text-ink-faint">
                      {a.note}
                    </span>
                  )}
                </span>
                <span
                  className={`shrink-0 text-[11px] font-medium ${
                    isOverdue
                      ? "text-danger"
                      : a.daysAway === 0
                        ? "text-warn"
                        : "text-ink-muted"
                  }`}
                >
                  {when}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {hidden > 0 && (
        <button
          onClick={() => setAll(true)}
          className="mt-2 text-xs text-accent hover:text-accent-strong"
        >
          Show {hidden} more
        </button>
      )}
    </section>
  );
}
