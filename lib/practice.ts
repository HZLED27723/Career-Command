import type { PracticeGoal, PracticeSession } from "./types";

/**
 * Practice maths (§7.45): dates, what's due when, progress, streaks. Pure
 * functions over goals and sessions so the page only renders.
 *
 * All dates are LOCAL calendar days as "YYYY-MM-DD" (the same convention as
 * parseLocalDate in lib/actions.ts): a session logged at 11pm counts for that
 * evening, not for tomorrow in UTC.
 */

export const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"] as const;
export const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAYS_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const pad = (n: number) => String(n).padStart(2, "0");

export const toIso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function fromIso(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export const addDays = (iso: string, n: number) => {
  const d = fromIso(iso);
  d.setDate(d.getDate() + n);
  return toIso(d);
};

/** 0 = Monday … 6 = Sunday. */
export const weekdayOf = (iso: string) => (fromIso(iso).getDay() + 6) % 7;

export const mondayOf = (iso: string) => addDays(iso, -weekdayOf(iso));

/** "Fri 4 Dec" */
export const shortDate = (iso: string) => {
  const d = fromIso(iso);
  return `${DAY_SHORT[weekdayOf(iso)]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

/** "Friday 4 December" */
export const longDate = (iso: string) => {
  const d = fromIso(iso);
  return `${DAYS_LONG[weekdayOf(iso)]} ${d.getDate()} ${MONTHS_LONG[d.getMonth()]}`;
};

/** "4 Dec" */
export const dayMonth = (iso: string) => {
  const d = fromIso(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

/** 75 → "1h 15m", 120 → "2h", 45 → "45m", 0 → "0m". */
export function fmtMinutes(m: number): string {
  const h = Math.floor(m / 60);
  const r = Math.round(m % 60);
  if (!h) return `${r}m`;
  return r ? `${h}h ${r}m` : `${h}h`;
}

/** "2h every day" / "45m on weekdays" / "30m Mon, Wed, Fri". */
export function describeSchedule(goal: Pick<PracticeGoal, "minutesPerDay" | "days">): string {
  const days = [...goal.days].sort((a, b) => a - b);
  const when =
    days.length === 7
      ? "every day"
      : days.join() === "0,1,2,3,4"
        ? "on weekdays"
        : days.join() === "5,6"
          ? "on weekends"
          : days.map((d) => DAY_SHORT[d]).join(", ");
  return `${fmtMinutes(goal.minutesPerDay)} ${when}`;
}

export const isDue = (goal: PracticeGoal, iso: string) =>
  iso >= goal.startDate && goal.days.includes(weekdayOf(iso));

/** Minutes logged, keyed "goalId|date". */
export type Totals = Map<string, number>;

export function totalsOf(sessions: PracticeSession[]): Totals {
  const t: Totals = new Map();
  for (const s of sessions) {
    const k = `${s.goalId}|${s.date}`;
    t.set(k, (t.get(k) ?? 0) + s.minutes);
  }
  return t;
}

export const minutesOn = (totals: Totals, goalId: number, iso: string) =>
  totals.get(`${goalId}|${iso}`) ?? 0;

export interface DayState {
  /** Goals due that day. */
  due: PracticeGoal[];
  /** Average share of each due goal's target met (each capped at 1); null when nothing is due. */
  fraction: number | null;
  /** Every due goal met its target. */
  hit: boolean;
  /** Everything logged that day, due or not. */
  minutes: number;
}

export function dayState(goals: PracticeGoal[], totals: Totals, iso: string): DayState {
  const due = goals.filter((g) => isDue(g, iso));
  const minutes = goals.reduce((sum, g) => sum + minutesOn(totals, g.id, iso), 0);
  if (!due.length) return { due, fraction: null, hit: false, minutes };
  const parts = due.map((g) => Math.min(minutesOn(totals, g.id, iso) / g.minutesPerDay, 1));
  const fraction = parts.reduce((a, b) => a + b, 0) / parts.length;
  return { due, fraction, hit: parts.every((p) => p >= 1), minutes };
}

/** 0 (nothing) … 4 (target hit), for the calendar's shading. */
export function heatLevel(fraction: number | null): number {
  if (fraction === null || fraction <= 0) return 0;
  if (fraction >= 1) return 4;
  if (fraction >= 0.67) return 3;
  if (fraction >= 0.34) return 2;
  return 1;
}

/** Each heat level's fill: Mint mixed in by how much of the day's targets were met. */
export const HEAT = [
  "var(--color-raised)",
  "color-mix(in srgb, var(--color-accent) 22%, var(--color-raised))",
  "color-mix(in srgb, var(--color-accent) 45%, var(--color-raised))",
  "color-mix(in srgb, var(--color-accent) 70%, var(--color-raised))",
  "var(--color-accent)",
] as const;

const earliestStart = (goals: PracticeGoal[]) =>
  goals.reduce<string | null>((min, g) => (!min || g.startDate < min ? g.startDate : min), null);

/**
 * Consecutive days, ending today, on which every due goal hit its target.
 * Days with nothing due neither count nor break it. Today only counts once
 * it's hit — until then the streak runs to yesterday, so it isn't "broken"
 * at breakfast.
 */
export function currentStreak(goals: PracticeGoal[], totals: Totals, today: string): number {
  const start = earliestStart(goals);
  if (!start) return 0;
  let n = 0;
  let iso = today;
  if (!dayState(goals, totals, today).hit) iso = addDays(today, -1);
  while (iso >= start) {
    const s = dayState(goals, totals, iso);
    if (s.due.length) {
      if (!s.hit) break;
      n++;
    }
    iso = addDays(iso, -1);
  }
  return n;
}

/** The longest run ever, by the same rules. */
export function bestStreak(goals: PracticeGoal[], totals: Totals, today: string): number {
  const start = earliestStart(goals);
  if (!start) return 0;
  let best = 0;
  let run = 0;
  for (let iso = start; iso <= today; iso = addDays(iso, 1)) {
    const s = dayState(goals, totals, iso);
    if (!s.due.length) continue;
    if (s.hit) best = Math.max(best, ++run);
    else if (iso !== today) run = 0; // an unfinished today doesn't end a run
  }
  return best;
}

/** Days in [from, to] with something due, and how many of them hit every target. */
export function onTargetDays(goals: PracticeGoal[], totals: Totals, from: string, to: string) {
  let due = 0;
  let hit = 0;
  for (let iso = from; iso <= to; iso = addDays(iso, 1)) {
    const s = dayState(goals, totals, iso);
    if (!s.due.length) continue;
    due++;
    if (s.hit) hit++;
  }
  return { due, hit };
}

/** Minutes logged in [from, to], optionally for one goal. */
export function minutesBetween(
  sessions: PracticeSession[],
  from: string,
  to: string,
  goalId?: number,
): number {
  return sessions
    .filter((s) => s.date >= from && s.date <= to && (goalId === undefined || s.goalId === goalId))
    .reduce((sum, s) => sum + s.minutes, 0);
}

/** One goal's streak, by the same rules as the overall one. */
export const goalStreak = (goal: PracticeGoal, totals: Totals, today: string) =>
  currentStreak([goal], totals, today);

/** A goal's weekly target in minutes: its daily target × the days it's due. */
export const weeklyTarget = (goal: PracticeGoal) => goal.minutesPerDay * goal.days.length;
