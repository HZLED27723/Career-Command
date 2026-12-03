"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { describeWhen, type ActionKind, type NextAction } from "@/lib/actions";
import { downloadIcs, upcoming } from "@/lib/calendar";
import { CalendarIcon } from "@/components/calendar/AddToCalendar";
import { NAV_ITEMS } from "@/components/layout/navItems";
import { ListRow, ListSection } from "@/components/ui/PhoneList";

/**
 * The dashboard on phones (§7.41). ScreenBench's home skeleton: greeting,
 * one hero strip of three numbers, the next three things to do, then a short
 * row per section. The desktop bento grid is unchanged.
 */

const KIND_DOT: Record<ActionKind, string> = {
  deadline: "bg-danger",
  interview: "bg-warn",
  "follow-up": "bg-info",
  learning: "bg-accent",
};

export function PhoneDashboardTop({
  today,
  greeting,
  subtitle,
  open,
  interviews,
  offers,
  seasonLabel,
}: {
  today: ReactNode;
  greeting: ReactNode;
  subtitle: string;
  open: number;
  interviews: number;
  offers: number;
  seasonLabel: string | null;
}) {
  return (
    <div className="md:hidden">
      <p className="text-xs text-ink-muted">{today}</p>
      <h2 data-page-title className="mt-1 text-[28px] leading-tight font-bold tracking-[-0.02em]">
        {greeting}
      </h2>
      <p className="mt-1 text-sm text-ink-muted">{subtitle}</p>

      <Link
        href="/tracker"
        aria-label={`${open} open, ${interviews} interviews, ${offers} offers. Open the tracker`}
        className="mt-5 grid grid-cols-3 rounded-2xl border border-edge bg-surface py-4 text-center active:bg-raised"
      >
        <Stat value={open} label="open" />
        <Stat value={interviews} label={interviews === 1 ? "interview" : "interviews"} tone="text-warn" divided />
        <Stat value={offers} label={offers === 1 ? "offer" : "offers"} tone="text-accent" divided />
      </Link>
      {seasonLabel && (
        <p className="mt-1.5 text-center text-[11px] text-ink-faint">{seasonLabel} applications</p>
      )}
    </div>
  );
}

function Stat({
  value,
  label,
  tone = "text-ink",
  divided,
}: {
  value: number;
  label: string;
  tone?: string;
  divided?: boolean;
}) {
  return (
    <div className={divided ? "border-l border-edge" : ""}>
      <p className={`font-mono text-[26px] leading-none font-semibold tabular-nums ${tone}`}>{value}</p>
      <p className="mt-1.5 text-xs text-ink-muted">{label}</p>
    </div>
  );
}

export function PhoneDashboardBody({
  actions,
  hasAnyApplication,
  summaries,
}: {
  actions: NextAction[];
  hasAnyApplication: boolean;
  /** The short status shown at the end of each section's row, by href. */
  summaries: Record<string, string>;
}) {
  const [showAll, setShowAll] = useState(false);
  // A fortnight out, like the desktop list.
  const soon = actions.filter((a) => a.daysAway <= 14);
  const shown = showAll ? soon : soon.slice(0, 3);
  const calendarable = upcoming(actions);

  return (
    <div className="md:hidden">
      {soon.length > 0 ? (
        <ListSection
          label="Next up"
          trail={
            soon.length > 3 ? (
              <button
                onClick={() => setShowAll((v) => !v)}
                data-inline
                className="font-sans text-xs font-medium tracking-normal text-accent"
              >
                {showAll ? "Show fewer" : `See all ${soon.length}`}
              </button>
            ) : (
              soon.length
            )
          }
        >
          {shown.map((a) => (
            <ListRow
              key={a.id}
              href={a.href}
              lead={<span aria-hidden className={`size-2 shrink-0 rounded-full ${KIND_DOT[a.kind]}`} />}
              // "Follow up · Stantec" on top; when, then the role, underneath.
              title={`${a.title} · ${a.subtitle.split(" · ")[0]}`}
              sub={
                <>
                  <span className={a.daysAway < 0 ? "text-danger" : a.daysAway === 0 ? "text-warn" : ""}>
                    {describeWhen(a)}
                  </span>
                  {a.subtitle.includes(" · ") && ` · ${a.subtitle.split(" · ").slice(1).join(" · ")}`}
                </>
              }
            />
          ))}
          {calendarable.length > 0 && (
            <ListRow
              onClick={() => downloadIcs(calendarable, "careercommand-dates")}
              lead={
                <span className="grid size-2 shrink-0 place-items-center text-accent">
                  <CalendarIcon className="size-4" />
                </span>
              }
              title={<span className="text-accent">Add to calendar</span>}
              sub={`${calendarable.length} upcoming date${calendarable.length === 1 ? "" : "s"} · Apple, Outlook, Google`}
              chevron={false}
            />
          )}
        </ListSection>
      ) : (
        !hasAnyApplication && (
          <ListSection label="Next up">
            <ListRow
              href="/tracker"
              title="Add your first application"
              sub="One role you're considering is enough to start."
            />
          </ListSection>
        )
      )}

      <ListSection label="Your workspace">
        {NAV_ITEMS.filter((n) => n.href !== "/").map(({ href, label, Icon, ...rest }) => (
          <ListRow
            key={href}
            href={href}
            lead={<Icon className="size-5 shrink-0 text-accent" />}
            title={"short" in rest && rest.short ? rest.short : label}
            trail={
              summaries[href] ? (
                <span className="shrink-0 text-xs text-ink-faint">{summaries[href]}</span>
              ) : undefined
            }
          />
        ))}
      </ListSection>
    </div>
  );
}
