"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { practiceGoalRepo, practiceSessionRepo } from "@/lib/db";
import {
  DAY_SHORT,
  HEAT,
  addDays,
  currentStreak,
  dayState,
  fmtMinutes,
  heatLevel,
  minutesOn,
  mondayOf,
  toIso,
  totalsOf,
} from "@/lib/practice";

/** Today as a local date, on the client only (same as the Practice page). */
function useToday(): string | null {
  return useSyncExternalStore(
    (cb) => {
      document.addEventListener("visibilitychange", cb);
      return () => document.removeEventListener("visibilitychange", cb);
    },
    () => toIso(new Date()),
    () => null,
  );
}

/**
 * The dashboard's 09 · Practice tile (the inside only; the page's Tile frames
 * it): current streak, this week as seven squares shaded like the Practice
 * calendar, and today's time against target. Reads only; writes nothing.
 */
export function PracticeTileBody() {
  const today = useToday();
  const goals = useLiveQuery(() => practiceGoalRepo.list(), []);
  const sessions = useLiveQuery(() => practiceSessionRepo.list(), []);
  const totals = useMemo(() => totalsOf(sessions ?? []), [sessions]);

  const label = <p className="font-mono text-xs text-accent">09 · Practice</p>;

  if (!today || goals === undefined || sessions === undefined) {
    return <div className="flex h-full flex-col p-5 lg:p-4">{label}</div>;
  }

  if (goals.length === 0) {
    return (
      <div className="flex h-full flex-col p-5 lg:p-4">
        {label}
        <p className="mt-3 font-mono text-2xl font-semibold tabular-nums lg:mt-1.5 lg:leading-7">0</p>
        <p className="mt-0.5 text-[11px] text-ink-muted">daily goals set</p>
        <p className="mt-2 truncate text-[11px] text-ink-faint max-md:whitespace-normal lg:mt-auto lg:pt-1">
          {"Set a daily goal →"}
        </p>
      </div>
    );
  }

  const streak = currentStreak(goals, totals, today);
  const todayDue = dayState(goals, totals, today).due;
  const target = todayDue.reduce((s, g) => s + g.minutesPerDay, 0);
  const done = todayDue.reduce(
    (s, g) => s + Math.min(minutesOn(totals, g.id, today), g.minutesPerDay),
    0,
  );
  const monday = mondayOf(today);
  const week = DAY_SHORT.map((letter, i) => {
    const iso = addDays(monday, i);
    const future = iso > today;
    const s = dayState(goals, totals, iso);
    return { iso, letter, future, due: s.due.length > 0, level: heatLevel(s.fraction) };
  });

  return (
    <div className="flex h-full flex-col p-5 lg:p-4">
      {label}
      <p className="mt-3 font-mono text-2xl font-semibold tabular-nums lg:mt-1.5 lg:leading-7">{streak}</p>
      <p className="mt-0.5 text-[11px] text-ink-muted">
        {streak === 1 ? "day streak" : "days in a row"}
      </p>
      <div
        className="mt-3 grid grid-cols-7 gap-1 lg:mt-2"
        role="img"
        aria-label={`This week: ${week
          .filter((d) => !d.future && d.due)
          .map(
            (d) =>
              `${d.letter} ${
                d.level === 4 ? "hit" : d.iso === today ? "in progress" : d.level ? "part" : "missed"
              }`,
          )
          .join(", ") || "nothing logged yet"}`}
      >
        {week.map((d) => (
          <span
            key={d.iso}
            className={`h-2.5 rounded-[3px] ${d.future ? "border border-dashed border-edge" : ""} ${
              d.iso === today ? "ring-1 ring-accent" : ""
            }`}
            style={{
              background: d.future ? "transparent" : d.due ? HEAT[d.level] : "var(--color-panel)",
            }}
          />
        ))}
      </div>
      <p className="mt-2 truncate text-[11px] text-ink-faint max-md:whitespace-normal lg:mt-auto lg:pt-1">
        {target > 0
          ? `${fmtMinutes(done)} of ${fmtMinutes(target)} today →`
          : "Nothing due today →"}
      </p>
    </div>
  );
}
