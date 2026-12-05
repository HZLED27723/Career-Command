"use client";

import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { practiceGoalRepo, practiceSessionRepo, skillRepo } from "@/lib/db";
import type { PracticeGoal, PracticeSession, Skill } from "@/lib/types";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ListRow, ListSection, PhoneTitle } from "@/components/ui/PhoneList";
import {
  DAY_LETTERS,
  HEAT,
  addDays,
  bestStreak,
  currentStreak,
  dayMonth,
  dayState,
  describeSchedule,
  fmtMinutes,
  goalStreak,
  heatLevel,
  longDate,
  minutesBetween,
  minutesOn,
  mondayOf,
  onTargetDays,
  shortDate,
  toIso,
  totalsOf,
  weeklyTarget,
  type Totals,
} from "@/lib/practice";

/**
 * Practice (§7.45, owner: "a calendar/tracker where I can input what
 * engineering activities I want to do … hold myself accountable"; picked the
 * History-calendar mockup as the page).
 *
 * Goals ("Learn Python, 2h every day") and the sessions logged against them.
 * The page leads with the accountability: current streak, days on target and
 * time logged, then a five-week calendar that fills in Mint as targets are
 * hit. A day shows its goals with quick +15m / +30m and Log…; a goal opens its
 * detail (streak, this week, weekly hours vs target, recent sessions).
 *
 * Phones (below lg): one column; forms in bottom sheets; a goal opens
 * full-screen with "Practice" to go back. Desktop: goal cards and the calendar
 * on the left, a side panel (day, goal, or a form) on the right.
 */

/** Today as a local date, read on the client only (no server/client mismatch). */
function useToday(): string | null {
  return useSyncExternalStore(
    (cb) => {
      // A new day starts while the app sits open; re-read when it comes back.
      document.addEventListener("visibilitychange", cb);
      return () => document.removeEventListener("visibilitychange", cb);
    },
    () => toIso(new Date()),
    () => null,
  );
}

/** Matches Tailwind's `lg`, where the side panel takes over from sheets. */
function useIsWide(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(min-width: 1024px)");
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => true,
  );
}

/** One colour per goal, in order; colour is never the only signal (names are always shown). */
const GOAL_COLOURS = ["bg-accent", "bg-info", "bg-warn", "bg-ok"] as const;
const colourOf = (goals: PracticeGoal[], id: number) =>
  GOAL_COLOURS[Math.max(0, goals.findIndex((g) => g.id === id)) % GOAL_COLOURS.length];

/** Starting values for a new goal (the empty state's examples). */
type GoalPreset = { name: string; minutesPerDay: number; days: number[] };

type Form =
  | { kind: "log"; goalId?: number; date: string }
  | { kind: "goal"; id?: number; preset?: GoalPreset };

export default function PracticePage() {
  const today = useToday();
  const isWide = useIsWide();
  const goals = useLiveQuery(() => practiceGoalRepo.list(), []);
  const sessions = useLiveQuery(() => practiceSessionRepo.list(), []);
  const skills = useLiveQuery(() => skillRepo.list(), []);

  const [selDate, setSelDate] = useState<string | null>(null);
  const [goalOpen, setGoalOpen] = useState<number | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  /** How many five-week pages back the calendar shows. */
  const [page, setPage] = useState(0);

  const sortedGoals = useMemo(
    () => [...(goals ?? [])].sort((a, b) => a.startDate.localeCompare(b.startDate) || a.id - b.id),
    [goals],
  );
  const totals = useMemo(() => totalsOf(sessions ?? []), [sessions]);

  if (!today || goals === undefined || sessions === undefined) {
    return (
      <div aria-hidden className="mx-auto max-w-6xl space-y-3 p-5">
        <div className="h-16 animate-pulse-soft rounded-xl bg-panel" />
        <div className="h-72 animate-pulse-soft rounded-2xl border border-edge bg-panel" />
      </div>
    );
  }

  const day = selDate ?? today;
  const openGoal = goalOpen !== null ? sortedGoals.find((g) => g.id === goalOpen) : undefined;
  const todayState = dayState(sortedGoals, totals, today);
  const todayTarget = todayState.due.reduce((s, g) => s + g.minutesPerDay, 0);
  const todayDone = todayState.due.reduce(
    (s, g) => s + Math.min(minutesOn(totals, g.id, today), g.minutesPerDay),
    0,
  );

  // The calendar: five Monday-start weeks ending with this week.
  const windowEnd = addDays(mondayOf(today), 6 - page * 35);
  const windowStart = addDays(windowEnd, -34);
  const statsTo = windowEnd < today ? windowEnd : today;
  const streak = currentStreak(sortedGoals, totals, today);
  const best = bestStreak(sortedGoals, totals, today);
  const target = onTargetDays(sortedGoals, totals, windowStart, statsTo);
  const logged = minutesBetween(sessions, windowStart, statsTo);

  const openForm = (f: Form) => setForm(f);
  const closeForm = () => setForm(null);

  const formNode = form ? (
    form.kind === "log" ? (
      <LogForm
        key={`log-${form.goalId ?? "any"}-${form.date}`}
        goals={sortedGoals}
        goalId={form.goalId}
        date={form.date}
        today={today}
        totals={totals}
        onDone={closeForm}
      />
    ) : (
      <GoalForm
        key={`goal-${form.id ?? form.preset?.name ?? "new"}`}
        goal={form.id !== undefined ? sortedGoals.find((g) => g.id === form.id) : undefined}
        preset={form.preset}
        skills={skills ?? []}
        today={today}
        onDone={(id) => {
          closeForm();
          if (id !== undefined && isWide) setGoalOpen(id);
        }}
        onDeleted={() => {
          closeForm();
          setGoalOpen(null);
        }}
      />
    )
  ) : null;

  const dayPanel = (
    <DayPanel
      date={day}
      today={today}
      goals={sortedGoals}
      totals={totals}
      sessions={sessions}
      onLog={(goalId) => openForm({ kind: "log", goalId, date: day })}
    />
  );

  /* ── Phones: a goal opens full-screen ─────────────────────────────── */
  if (!isWide && openGoal) {
    return (
      <div className="mx-auto max-w-2xl p-5">
        <button
          onClick={() => setGoalOpen(null)}
          className="mb-3 flex items-center gap-1 text-[15px] text-accent"
        >
          <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-none stroke-current" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 6l-6 6 6 6" />
          </svg>
          Practice
        </button>
        <GoalDetail
          goal={openGoal}
          goals={sortedGoals}
          sessions={sessions}
          totals={totals}
          today={today}
          skill={(skills ?? []).find((s) => s.id === openGoal.skillId)}
          onLog={() => openForm({ kind: "log", goalId: openGoal.id, date: today })}
          onEdit={() => openForm({ kind: "goal", id: openGoal.id })}
        />
        <BottomSheet open={form !== null} onClose={closeForm} label="Practice" hideFrom="lg:hidden">
          <div className="px-5 pb-4">{formNode}</div>
        </BottomSheet>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl p-5 lg:px-8">
      {/* ── Titles ───────────────────────────────────────────────────── */}
      <PhoneTitle
        title="Practice"
        sub={
          sortedGoals.length
            ? todayTarget
              ? `${longDate(today)} · ${fmtMinutes(todayDone)} of ${fmtMinutes(todayTarget)} today`
              : `${longDate(today)} · nothing due today`
            : "A little every day, kept honest by a calendar"
        }
        onAdd={() => openForm({ kind: "goal" })}
        addLabel="New goal"
      />
      <div className="mb-5 hidden flex-wrap items-end justify-between gap-4 md:flex">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-accent">Daily practice</p>
          <h2 className="mt-0.5 text-2xl font-semibold tracking-tight">Practice</h2>
          <p className="mt-1 max-w-xl text-sm text-ink-muted">
            Small sessions, logged every day. The calendar keeps you honest.
          </p>
        </div>
        {sortedGoals.length > 0 && (
          <button
            onClick={() => openForm({ kind: "goal" })}
            className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-bg transition-colors hover:bg-accent-strong"
          >
            + New goal
          </button>
        )}
      </div>

      {sortedGoals.length === 0 ? (
        // Desktop has no sheet, so the form needs its own panel here too:
        // without it "Set your first goal" did nothing on wide screens.
        <div
          className={`grid grid-cols-[minmax(0,1fr)] items-start gap-6 ${
            formNode && isWide ? "lg:grid-cols-[minmax(0,1fr)_20rem]" : ""
          }`}
        >
          <EmptyState
            onStart={(preset) => openForm({ kind: "goal", preset })}
            picked={form?.kind === "goal" ? form.preset?.name ?? "" : null}
          />
          {formNode && isWide && (
            <aside className="sticky top-5 hidden rounded-2xl border border-edge bg-panel p-5 lg:block">
              {formNode}
            </aside>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0">
            {/* Desktop: today + one card per goal */}
            <div className="mb-5 hidden grid-cols-2 gap-3 lg:grid xl:grid-cols-3">
              <div className="rounded-xl border border-accent-dim bg-accent-dim p-4">
                <p className="font-mono text-[10px] uppercase tracking-widest text-accent">Today</p>
                <p className="mt-1 text-2xl font-semibold">
                  {fmtMinutes(todayDone)}
                  {todayTarget > 0 && (
                    <span className="text-sm font-normal text-ink-muted"> / {fmtMinutes(todayTarget)}</span>
                  )}
                </p>
                <p className="mt-1 text-sm text-accent-strong">
                  {streak > 0 ? `${streak}-day streak` : "Start a streak today"}
                </p>
              </div>
              {sortedGoals.map((g) => {
                const m = minutesOn(totals, g.id, today);
                const due = dayState([g], totals, today).due.length > 0;
                return (
                  <button
                    key={g.id}
                    onClick={() => {
                      setForm(null);
                      setGoalOpen(g.id);
                    }}
                    aria-current={goalOpen === g.id ? "true" : undefined}
                    className={`rounded-xl border p-4 text-left transition-colors ${
                      goalOpen === g.id ? "border-accent-dim bg-raised" : "border-edge bg-panel hover:border-edge-strong"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className={`size-2 rounded-full ${colourOf(sortedGoals, g.id)}`} />
                      <span className="truncate text-sm font-semibold">{g.name}</span>
                    </span>
                    <span className="mt-0.5 block text-xs text-ink-muted">{describeSchedule(g)}</span>
                    <ProgressBar value={due ? m / g.minutesPerDay : 0} className={colourOf(sortedGoals, g.id)} />
                    <span className="mt-1.5 block text-xs text-ink-muted">
                      {due ? `${fmtMinutes(m)} of ${fmtMinutes(g.minutesPerDay)} today` : "Not due today"}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Accountability: the three numbers */}
            <div className="grid grid-cols-3 gap-2">
              <Stat value={String(streak)} label={best > streak ? `day streak · best ${best}` : "day streak"} accent={streak > 0} />
              <Stat value={`${target.hit}/${target.due}`} label="days on target" />
              <Stat value={fmtMinutes(logged)} label="logged" />
            </div>

            {/* The calendar */}
            <div className="mt-4 rounded-2xl border border-edge bg-panel p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">
                  {dayMonth(windowStart)} – {dayMonth(windowEnd)}
                </p>
                <div className="flex items-center gap-1">
                  <NavButton label="Earlier weeks" onClick={() => setPage((p) => p + 1)} dir="left" />
                  {page > 0 && (
                    <button
                      onClick={() => setPage(0)}
                      className="rounded-md px-2 py-1 text-xs text-accent hover:bg-raised"
                    >
                      This week
                    </button>
                  )}
                  <NavButton label="Later weeks" onClick={() => setPage((p) => Math.max(0, p - 1))} dir="right" disabled={page === 0} />
                </div>
              </div>
              <Calendar
                start={windowStart}
                today={today}
                selected={day}
                goals={sortedGoals}
                totals={totals}
                onSelect={(iso) => {
                  setSelDate(iso);
                  setGoalOpen(null);
                  setForm(null);
                }}
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-faint">
                <span className="flex items-center gap-1.5 lg:hidden">
                  Less
                  {HEAT.map((c, i) => (
                    <span key={i} className="size-3 rounded-[3px]" style={{ background: c }} />
                  ))}
                  Target hit
                </span>
                <span className="hidden flex-wrap gap-3 lg:flex">
                  {sortedGoals.map((g) => (
                    <span key={g.id} className="flex items-center gap-1.5">
                      <span className={`h-1 w-3 rounded-full ${colourOf(sortedGoals, g.id)}`} />
                      {g.name}
                    </span>
                  ))}
                </span>
              </div>
            </div>

            {/* Phones: the chosen day, then the goals */}
            <div className="mt-4 lg:hidden">{dayPanel}</div>
            <div className="lg:hidden">
              <ListSection label="Goals" trail={sortedGoals.length}>
                {sortedGoals.map((g) => (
                  <ListRow
                    key={g.id}
                    lead={<span className={`size-2.5 shrink-0 rounded-full ${colourOf(sortedGoals, g.id)}`} />}
                    title={g.name}
                    sub={describeSchedule(g)}
                    trail={
                      <span className="shrink-0 font-mono text-xs text-ink-muted">
                        {goalStreak(g, totals, today) > 0 ? `${goalStreak(g, totals, today)}d` : ""}
                      </span>
                    }
                    onClick={() => setGoalOpen(g.id)}
                  />
                ))}
              </ListSection>
            </div>
          </div>

          {/* Desktop: the side panel */}
          <aside className="sticky top-5 hidden rounded-2xl border border-edge bg-panel p-5 lg:block">
            {formNode ??
              (openGoal ? (
                <GoalDetail
                  goal={openGoal}
                  goals={sortedGoals}
                  sessions={sessions}
                  totals={totals}
                  today={today}
                  skill={(skills ?? []).find((s) => s.id === openGoal.skillId)}
                  onLog={() => openForm({ kind: "log", goalId: openGoal.id, date: today })}
                  onEdit={() => openForm({ kind: "goal", id: openGoal.id })}
                  onClose={() => setGoalOpen(null)}
                />
              ) : (
                dayPanel
              ))}
          </aside>
        </div>
      )}

      {/* Phones: forms in a sheet */}
      {!isWide && (
        <BottomSheet open={form !== null} onClose={closeForm} label="Practice" hideFrom="lg:hidden">
          <div className="px-5 pb-4">{formNode}</div>
        </BottomSheet>
      )}
    </div>
  );
}

/* ── Pieces ─────────────────────────────────────────────────────────── */

function Stat({ value, label, accent = false }: { value: string; label: string; accent?: boolean }) {
  return (
    <div className="rounded-xl border border-edge bg-panel px-3 py-2.5">
      <p className={`text-lg leading-tight font-semibold tracking-tight whitespace-nowrap tabular-nums ${accent ? "text-accent" : ""}`}>{value}</p>
      <p className="text-xs text-ink-muted">{label}</p>
    </div>
  );
}

function ProgressBar({ value, className }: { value: number; className: string }) {
  return (
    <span className="mt-3 block h-1.5 overflow-hidden rounded-full bg-raised">
      <span
        className={`block h-full rounded-full transition-[width] duration-500 ${className}`}
        style={{ width: `${Math.min(1, Math.max(0, value)) * 100}%` }}
      />
    </span>
  );
}

function NavButton({
  label,
  onClick,
  dir,
  disabled,
}: {
  label: string;
  onClick: () => void;
  dir: "left" | "right";
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="grid size-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-raised hover:text-ink disabled:opacity-30"
    >
      <svg viewBox="0 0 24 24" aria-hidden className={`size-4 fill-none stroke-current ${dir === "left" ? "rotate-180" : ""}`} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 6l6 6-6 6" />
      </svg>
    </button>
  );
}

/**
 * Five Monday-start weeks. Phones: each day is shaded by how much of its
 * targets were met. Desktop: a bar per due goal, filled to its share.
 */
function Calendar({
  start,
  today,
  selected,
  goals,
  totals,
  onSelect,
}: {
  start: string;
  today: string;
  selected: string;
  goals: PracticeGoal[];
  totals: Totals;
  onSelect: (iso: string) => void;
}) {
  const days = Array.from({ length: 35 }, (_, i) => addDays(start, i));
  return (
    <div>
      <div className="mb-1.5 grid grid-cols-7 gap-1.5">
        {DAY_LETTERS.map((d, i) => (
          <span key={i} className="text-center text-[11px] text-ink-faint">
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {days.map((iso) => {
          const future = iso > today;
          const s = dayState(goals, totals, iso);
          const level = future ? 0 : heatLevel(s.fraction);
          const isToday = iso === today;
          const isSel = iso === selected;
          const n = Number(iso.slice(8));
          return (
            <button
              key={iso}
              data-inline
              disabled={future}
              onClick={() => onSelect(iso)}
              aria-pressed={isSel}
              aria-label={`${shortDate(iso)}${s.due.length && !future ? `, ${s.hit ? "target hit" : `${Math.round((s.fraction ?? 0) * 100)}% of target`}` : ""}`}
              className={`relative flex aspect-square flex-col items-center justify-center rounded-lg text-[11px] tabular-nums transition-shadow lg:aspect-auto lg:h-14 lg:items-start lg:justify-between lg:p-1.5 lg:![background:var(--color-surface)] ${
                future
                  ? "border border-dashed border-edge text-ink-faint/60"
                  : s.due.length
                    ? level >= 3
                      ? "text-bg lg:text-ink-muted"
                      : "text-ink-muted"
                    : "text-ink-faint"
              } ${isSel ? "ring-2 ring-ink lg:ring-accent" : isToday ? "ring-1 ring-accent" : ""}`}
              style={{ background: future || !s.due.length ? "transparent" : HEAT[level] }}
            >
              <span>
                {n}
                {n === 1 && <span className="hidden lg:inline"> {dayMonth(iso).split(" ")[1]}</span>}
              </span>
              {!future && s.due.length > 0 && (
                <span className="hidden w-full flex-col gap-0.5 lg:flex">
                  {s.due.map((g) => (
                    <span key={g.id} className="block h-1 overflow-hidden rounded-full bg-raised">
                      <span
                        className={`block h-full rounded-full ${colourOf(goals, g.id)}`}
                        style={{ width: `${Math.min(1, minutesOn(totals, g.id, iso) / g.minutesPerDay) * 100}%` }}
                      />
                    </span>
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** A day: each due goal with its progress and quick logging, then what was logged. */
function DayPanel({
  date,
  today,
  goals,
  totals,
  sessions,
  onLog,
}: {
  date: string;
  today: string;
  goals: PracticeGoal[];
  totals: Totals;
  sessions: PracticeSession[];
  onLog: (goalId?: number) => void;
}) {
  const s = dayState(goals, totals, date);
  const logged = sessions.filter((x) => x.date === date).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const quick = (goalId: number, minutes: number) =>
    void practiceSessionRepo.add({ goalId, date, minutes });
  // Goals due that day, plus any logged against on a day they weren't due.
  const shown = goals.filter((g) => s.due.includes(g) || logged.some((x) => x.goalId === g.id));

  return (
    <div className="rounded-2xl border border-edge bg-panel p-4 lg:border-0 lg:bg-transparent lg:p-0">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-[15px] font-semibold">{date === today ? "Today" : shortDate(date)}</p>
        {s.due.length > 0 && (
          <p className={`text-xs ${s.hit ? "text-accent" : "text-ink-muted"}`}>
            {s.hit ? "All targets hit" : `${s.due.filter((g) => minutesOn(totals, g.id, date) >= g.minutesPerDay).length} of ${s.due.length} targets hit`}
          </p>
        )}
      </div>

      {shown.length === 0 ? (
        <p className="mt-3 text-sm text-ink-muted">Nothing due{date === today ? " today" : ""}.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {shown.map((g) => {
            const m = minutesOn(totals, g.id, date);
            const due = s.due.includes(g);
            return (
              <li key={g.id}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className={`size-2 shrink-0 rounded-full ${colourOf(goals, g.id)}`} />
                    <span className="truncate font-medium">{g.name}</span>
                  </span>
                  <span className={`shrink-0 tabular-nums ${due && m >= g.minutesPerDay ? "text-accent" : "text-ink-muted"}`}>
                    {fmtMinutes(m)}
                    {due && ` / ${fmtMinutes(g.minutesPerDay)}`}
                  </span>
                </div>
                {due && <ProgressBar value={m / g.minutesPerDay} className={colourOf(goals, g.id)} />}
                <div className="mt-2 flex gap-1.5">
                  {[15, 30].map((mins) => (
                    <button
                      key={mins}
                      onClick={() => quick(g.id, mins)}
                      className="rounded-full border border-edge bg-surface px-3 py-1 text-xs text-ink transition-colors hover:border-accent"
                    >
                      +{mins}m
                    </button>
                  ))}
                  <button
                    onClick={() => onLog(g.id)}
                    className="rounded-full border border-edge bg-surface px-3 py-1 text-xs text-ink-muted transition-colors hover:border-accent hover:text-ink"
                  >
                    Log…
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {logged.length > 0 && (
        <div className="mt-4 border-t border-edge pt-3">
          <p className="mb-1.5 text-xs tracking-wide text-ink-faint uppercase">Logged</p>
          <ul className="space-y-1.5">
            {logged.map((x) => (
              <SessionLine key={x.id} session={x} goals={goals} showGoal />
            ))}
          </ul>
        </div>
      )}

      <button
        onClick={() => onLog()}
        className="mt-4 w-full rounded-xl bg-accent py-2.5 text-sm font-semibold text-bg transition-colors hover:bg-accent-strong"
      >
        Log a session
      </button>
    </div>
  );
}

function SessionLine({
  session,
  goals,
  showGoal = false,
  showDate = false,
}: {
  session: PracticeSession;
  goals: PracticeGoal[];
  showGoal?: boolean;
  showDate?: boolean;
}) {
  const g = goals.find((x) => x.id === session.goalId);
  return (
    <li className="group flex items-start gap-2 text-sm">
      {showDate && <span className="w-16 shrink-0 text-xs leading-5 text-ink-faint">{shortDate(session.date).replace(/ \w+$/, "")}</span>}
      <span className="min-w-0 flex-1">
        {showGoal && g && <span className="font-medium">{g.name}</span>}
        {showGoal && g && session.note && <span className="text-ink-muted"> · </span>}
        {session.note && <span className="text-ink-muted">{session.note}</span>}
      </span>
      <span className="shrink-0 tabular-nums">{fmtMinutes(session.minutes)}</span>
      <button
        data-inline
        onClick={() => void practiceSessionRepo.removeWithUndo(session.id)}
        aria-label="Delete session"
        title="Delete session"
        className="grid size-6 shrink-0 place-items-center rounded text-ink-faint transition-colors hover:text-danger"
      >
        <svg viewBox="0 0 24 24" aria-hidden className="size-3 fill-none stroke-current" strokeWidth={2.5} strokeLinecap="round">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </li>
  );
}

/** One goal: streak, this week, total, weekly hours vs target, recent sessions. */
function GoalDetail({
  goal,
  goals,
  sessions,
  totals,
  today,
  skill,
  onLog,
  onEdit,
  onClose,
}: {
  goal: PracticeGoal;
  goals: PracticeGoal[];
  sessions: PracticeSession[];
  totals: Totals;
  today: string;
  skill?: Skill;
  onLog: () => void;
  onEdit: () => void;
  onClose?: () => void;
}) {
  const mine = sessions.filter((s) => s.goalId === goal.id).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const total = mine.reduce((sum, s) => sum + s.minutes, 0);
  const monday = mondayOf(today);
  const thisWeek = minutesBetween(sessions, monday, addDays(monday, 6), goal.id);
  const weekly = weeklyTarget(goal);
  const weeks = [3, 2, 1, 0].map((back) => {
    const from = addDays(monday, -7 * back);
    return { from, minutes: minutesBetween(sessions, from, addDays(from, 6), goal.id) };
  });
  const peak = Math.max(weekly, ...weeks.map((w) => w.minutes), 1);
  const todayM = minutesOn(totals, goal.id, today);
  const left = Math.max(0, goal.minutesPerDay - todayM);
  const dueToday = dayState([goal], totals, today).due.length > 0;

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-2xl font-semibold tracking-tight lg:text-xl">
            <span className={`size-2.5 shrink-0 rounded-full ${colourOf(goals, goal.id)}`} />
            {goal.name}
          </h3>
          <p className="mt-1 text-sm text-ink-muted">
            {describeSchedule(goal)} · since {dayMonth(goal.startDate)}
            {skill && <span className="text-accent"> · Skill: {skill.name}</span>}
          </p>
        </div>
        {onClose && (
          <button onClick={onClose} className="shrink-0 text-sm text-ink-muted hover:text-ink">
            Close
          </button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <Stat value={String(goalStreak(goal, totals, today))} label="day streak" accent />
        <Stat value={fmtMinutes(thisWeek)} label={`of ${fmtMinutes(weekly)} this week`} />
        <Stat value={fmtMinutes(total)} label="in total" />
      </div>

      <div className="mt-4 rounded-xl border border-edge bg-surface p-3.5">
        <p className="text-xs text-ink-muted">Hours per week · target {fmtMinutes(weekly)}</p>
        <div className="relative mt-3 flex h-24 items-end gap-3">
          <span
            aria-hidden
            className="absolute inset-x-0 border-t border-dashed border-accent/60"
            style={{ bottom: `${(weekly / peak) * 100}%` }}
          />
          {weeks.map((w, i) => (
            <span key={w.from} className="flex h-full flex-1 items-end">
              <span
                className={`block w-full rounded-t-md ${i === 3 ? "bg-accent/45" : colourOf(goals, goal.id)}`}
                style={{ height: `${Math.max(2, (w.minutes / peak) * 100)}%` }}
                title={`${fmtMinutes(w.minutes)} in the week of ${dayMonth(w.from)}`}
              />
            </span>
          ))}
        </div>
        <div className="mt-1.5 flex gap-3 text-center text-[11px] text-ink-faint">
          {weeks.map((w, i) => (
            <span key={w.from} className="flex-1">
              {i === 3 ? "This week" : dayMonth(w.from)}
            </span>
          ))}
        </div>
      </div>

      <button
        onClick={onLog}
        className="mt-4 w-full rounded-xl bg-accent py-3 text-[15px] font-semibold text-bg transition-colors hover:bg-accent-strong"
      >
        {dueToday && left > 0 ? `Log a session · ${fmtMinutes(left)} left today` : "Log a session"}
      </button>

      <p className="mt-5 mb-1.5 text-xs tracking-wide text-ink-faint uppercase">Recent sessions</p>
      {mine.length === 0 ? (
        <p className="text-sm text-ink-muted">Nothing logged yet. Your first session starts the streak.</p>
      ) : (
        <ul className="space-y-2">
          {mine.slice(0, 8).map((s) => (
            <SessionLine key={s.id} session={s} goals={goals} showDate />
          ))}
        </ul>
      )}

      <button
        onClick={onEdit}
        className="mt-5 w-full rounded-xl border border-edge-strong py-2.5 text-sm text-ink-muted transition-colors hover:text-ink"
      >
        Edit goal
      </button>
    </div>
  );
}

const DURATIONS = [15, 30, 45, 60, 90, 120, 180];

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-xl border px-2 py-2 text-sm transition-colors ${
        on ? "border-accent bg-accent font-semibold text-bg" : "border-edge bg-surface text-ink hover:border-edge-strong"
      }`}
    >
      {children}
    </button>
  );
}

const FieldLabel = ({ children }: { children: ReactNode }) => (
  <p className="mt-4 mb-2 text-xs tracking-wide text-ink-faint uppercase">{children}</p>
);

/** Log a session: which goal, when, how long, what (optional). */
function LogForm({
  goals,
  goalId,
  date,
  today,
  totals,
  onDone,
}: {
  goals: PracticeGoal[];
  goalId?: number;
  date: string;
  today: string;
  totals: Totals;
  onDone: () => void;
}) {
  const [gid, setGid] = useState<number>(goalId ?? goals[0]?.id);
  const [when, setWhen] = useState(date);
  const [minutes, setMinutes] = useState<number | null>(null);
  const [custom, setCustom] = useState("");
  const [note, setNote] = useState("");
  const goal = goals.find((g) => g.id === gid);
  const mins = minutes ?? (Number(custom) > 0 ? Math.round(Number(custom)) : 0);
  const after = goal ? minutesOn(totals, goal.id, when) + mins : 0;
  const finishes =
    goal && mins > 0 && dayState([goal], totals, when).due.length > 0 &&
    minutesOn(totals, goal.id, when) < goal.minutesPerDay && after >= goal.minutesPerDay;

  const save = async () => {
    if (!goal || mins <= 0) return;
    await practiceSessionRepo.add({ goalId: goal.id, date: when, minutes: mins, note: note.trim() || undefined });
    onDone();
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <button onClick={onDone} className="text-sm text-ink-muted hover:text-ink">
          Cancel
        </button>
        <p className="text-[15px] font-semibold">{goal ? `Log ${goal.name}` : "Log a session"}</p>
        <button onClick={save} disabled={!goal || mins <= 0} className="text-sm font-semibold text-accent disabled:opacity-35">
          Save
        </button>
      </div>

      {goals.length > 1 && (
        <>
          <FieldLabel>Goal</FieldLabel>
          <div className="flex flex-wrap gap-1.5">
            {goals.map((g) => (
              <Chip key={g.id} on={g.id === gid} onClick={() => setGid(g.id)}>
                <span className="px-1.5">{g.name}</span>
              </Chip>
            ))}
          </div>
        </>
      )}

      <FieldLabel>When</FieldLabel>
      <div className="grid grid-cols-3 gap-1.5">
        <Chip on={when === today} onClick={() => setWhen(today)}>Today</Chip>
        <Chip on={when === addDays(today, -1)} onClick={() => setWhen(addDays(today, -1))}>Yesterday</Chip>
        <label
          className={`relative grid place-items-center rounded-xl border px-2 py-2 text-sm ${
            when !== today && when !== addDays(today, -1) ? "border-accent bg-accent font-semibold text-bg" : "border-edge bg-surface text-ink"
          }`}
        >
          {when !== today && when !== addDays(today, -1) ? shortDate(when).replace(/^\w+ /, "") : "Pick date"}
          <input
            type="date"
            value={when}
            max={today}
            onChange={(e) => e.target.value && setWhen(e.target.value)}
            aria-label="Pick a date"
            className="absolute inset-0 cursor-pointer opacity-0"
          />
        </label>
      </div>

      <FieldLabel>How long</FieldLabel>
      <div className="grid grid-cols-4 gap-1.5">
        {DURATIONS.map((d) => (
          <Chip
            key={d}
            on={minutes === d}
            onClick={() => {
              setMinutes(d);
              setCustom("");
            }}
          >
            {fmtMinutes(d)}
          </Chip>
        ))}
        <input
          value={custom}
          onChange={(e) => {
            setCustom(e.target.value.replace(/[^\d]/g, ""));
            setMinutes(null);
          }}
          inputMode="numeric"
          placeholder="min"
          aria-label="Other length in minutes"
          className={`min-w-0 rounded-xl border bg-surface px-2 py-2 text-center text-sm outline-none ${
            custom ? "border-accent" : "border-edge"
          }`}
        />
      </div>

      <FieldLabel>What did you work on? (optional)</FieldLabel>
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && save()}
        placeholder="Pandas: merging the lab sheets"
        className="w-full rounded-xl border border-edge bg-surface px-3.5 py-2.5 text-sm outline-none placeholder:text-ink-faint focus:border-accent-dim"
      />

      {finishes && (
        <p className="mt-3 text-sm text-accent">This finishes {when === today ? "today's" : "that day's"} target.</p>
      )}

      <button
        onClick={save}
        disabled={!goal || mins <= 0}
        className="mt-5 w-full rounded-xl bg-accent py-3 text-[15px] font-semibold text-bg transition-[background-color,opacity] hover:bg-accent-strong disabled:opacity-35"
      >
        Save session
      </button>
    </div>
  );
}

const MINUTE_CHOICES = [15, 30, 45, 60, 90, 120];

/** New goal / edit goal: name, minutes a day, which days, optional skill. */
function GoalForm({
  goal,
  preset,
  skills,
  today,
  onDone,
  onDeleted,
}: {
  goal?: PracticeGoal;
  /** New goals only: fill the form from an example, still fully editable. */
  preset?: GoalPreset;
  skills: Skill[];
  today: string;
  onDone: (id?: number) => void;
  onDeleted: () => void;
}) {
  const start = goal ?? preset;
  const [name, setName] = useState(start?.name ?? "");
  const [minutes, setMinutes] = useState<number>(start?.minutesPerDay ?? 60);
  const [custom, setCustom] = useState(
    start && !MINUTE_CHOICES.includes(start.minutesPerDay) ? String(start.minutesPerDay) : "",
  );
  const [days, setDays] = useState<number[]>(start?.days ?? [0, 1, 2, 3, 4, 5, 6]);
  const [skillId, setSkillId] = useState<number | undefined>(goal?.skillId);
  const perDay = custom ? Math.round(Number(custom)) : minutes;
  const valid = name.trim() && perDay > 0 && days.length > 0;

  const save = async () => {
    if (!valid) return;
    const data = { name: name.trim(), minutesPerDay: perDay, days: [...days].sort((a, b) => a - b), skillId };
    if (goal) {
      await practiceGoalRepo.update(goal.id, data);
      onDone(goal.id);
    } else {
      const id = await practiceGoalRepo.add({ ...data, startDate: today });
      onDone(id);
    }
  };
  const toggleDay = (d: number) =>
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));

  return (
    <div>
      <div className="flex items-center justify-between">
        <button onClick={() => onDone()} className="text-sm text-ink-muted hover:text-ink">
          Cancel
        </button>
        <p className="text-[15px] font-semibold">{goal ? "Edit goal" : "New goal"}</p>
        <button onClick={save} disabled={!valid} className="text-sm font-semibold text-accent disabled:opacity-35">
          Save
        </button>
      </div>

      <FieldLabel>What will you practise?</FieldLabel>
      <input
        autoFocus={!goal}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Learn Python, CAD exercises, FEA reading"
        aria-label="Goal name"
        className="w-full rounded-xl border border-edge bg-surface px-3.5 py-2.5 text-[15px] outline-none placeholder:text-ink-faint focus:border-accent-dim"
      />

      <FieldLabel>How long each day</FieldLabel>
      <div className="grid grid-cols-4 gap-1.5">
        {MINUTE_CHOICES.map((m) => (
          <Chip
            key={m}
            on={!custom && minutes === m}
            onClick={() => {
              setMinutes(m);
              setCustom("");
            }}
          >
            {fmtMinutes(m)}
          </Chip>
        ))}
        <input
          value={custom}
          onChange={(e) => setCustom(e.target.value.replace(/[^\d]/g, ""))}
          inputMode="numeric"
          placeholder="min"
          aria-label="Other daily target in minutes"
          className={`col-span-2 min-w-0 rounded-xl border bg-surface px-2 py-2 text-center text-sm outline-none ${
            custom ? "border-accent" : "border-edge"
          }`}
        />
      </div>

      <FieldLabel>Which days</FieldLabel>
      <div className="grid grid-cols-7 gap-1">
        {DAY_LETTERS.map((d, i) => (
          <button
            key={i}
            type="button"
            onClick={() => toggleDay(i)}
            aria-pressed={days.includes(i)}
            aria-label={["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"][i]}
            className={`aspect-square rounded-full text-sm transition-colors ${
              days.includes(i) ? "bg-accent font-semibold text-bg" : "border border-edge bg-surface text-ink-muted"
            }`}
          >
            {d}
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-3 text-xs">
        <button type="button" onClick={() => setDays([0, 1, 2, 3, 4, 5, 6])} className="text-accent">
          Every day
        </button>
        <button type="button" onClick={() => setDays([0, 1, 2, 3, 4])} className="text-accent">
          Weekdays
        </button>
      </div>

      {skills.length > 0 && (
        <>
          <FieldLabel>Builds a skill (optional)</FieldLabel>
          <select
            value={skillId ?? ""}
            onChange={(e) => setSkillId(e.target.value ? Number(e.target.value) : undefined)}
            aria-label="Linked skill"
            className="w-full rounded-xl border border-edge bg-surface px-3 py-2.5 text-sm outline-none focus:border-accent-dim"
          >
            <option value="">None</option>
            {[...skills].sort((a, b) => a.name.localeCompare(b.name)).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </>
      )}

      <button
        onClick={save}
        disabled={!valid}
        className="mt-5 w-full rounded-xl bg-accent py-3 text-[15px] font-semibold text-bg transition-[background-color,opacity] hover:bg-accent-strong disabled:opacity-35"
      >
        {goal ? "Save changes" : "Start this goal"}
      </button>
      {goal && (
        <button
          onClick={() => {
            onDeleted();
            void practiceGoalRepo.removeWithUndo(goal.id);
          }}
          className="mt-2 w-full rounded-xl py-2.5 text-sm text-danger transition-colors hover:bg-danger/10"
        >
          Delete goal and its sessions
        </button>
      )}
    </div>
  );
}

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [0, 1, 2, 3, 4];

/** Examples to start from. Each only fills the form; nothing is saved until Save. */
const GOAL_PRESETS: (GoalPreset & { when: string })[] = [
  { name: "Learn Python", minutesPerDay: 120, days: EVERY_DAY, when: "2h · every day" },
  { name: "CAD exercises", minutesPerDay: 60, days: WEEKDAYS, when: "1h · weekdays" },
  { name: "Interview answers, out loud", minutesPerDay: 15, days: WEEKDAYS, when: "15m · weekdays" },
];

/** A made-up five weeks, only to show how the calendar fills in. */
const SAMPLE_FILL = [
  0, 0, 0.3, 0, 0.5, 0, 0,
  0.4, 1, 0.6, 1, 0, 0.3, 0,
  1, 1, 0.5, 1, 1, 0, 0.6,
  1, 0.7, 1, 1, 1, 0.4, 1,
  1, 1, 1, 0.8, 1, 1, 1,
];

function EmptyState({
  onStart,
  picked,
}: {
  onStart: (preset?: GoalPreset) => void;
  /** Which example the open form came from ("" = blank form, null = closed). */
  picked: string | null;
}) {
  return (
    <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,17rem)] md:gap-8">
      <div>
        {/* Phones already have the large title and its line above. */}
        <p className="text-lg font-semibold max-md:hidden">Practise a little every day</p>
        <p className="mt-1 max-w-md text-sm leading-relaxed text-ink-muted max-md:mt-0">
          Set a daily target, log your sessions, and the calendar fills in as
          you keep it up. Start from an example or write your own.
        </p>

        <ul className="mt-5 overflow-hidden rounded-2xl border border-edge bg-surface">
          {GOAL_PRESETS.map((p) => {
            const on = picked === p.name;
            return (
              <li key={p.name} className="border-b border-edge last:border-b-0">
                <button
                  onClick={() => onStart(p)}
                  aria-pressed={on}
                  className={`flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                    on ? "bg-raised" : "hover:bg-panel"
                  }`}
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium">{p.name}</span>
                    <span className="mt-0.5 block font-mono text-xs text-ink-muted">{p.when}</span>
                  </span>
                  <span className={`text-sm font-medium ${on ? "text-accent-strong" : "text-accent"}`}>
                    {on ? "Editing" : "Use"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <button
          onClick={() => onStart()}
          className={`mt-4 w-full rounded-xl py-3 text-[15px] font-semibold transition-colors md:w-auto md:px-6 ${
            picked === ""
              ? "bg-accent-dim text-accent-strong"
              : "bg-accent text-bg hover:bg-accent-strong"
          }`}
        >
          Write your own goal
        </button>
      </div>

      {/* Preview only: a made-up month, so the calendar's purpose is clear. */}
      <figure aria-hidden className="rounded-2xl border border-edge bg-surface p-4">
        <figcaption className="font-mono text-[10px] uppercase tracking-widest text-ink-faint">
          How the calendar fills in
        </figcaption>
        <div className="mt-3 grid grid-cols-7 gap-1">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <span key={i} className="text-center font-mono text-[9px] text-ink-faint">
              {d}
            </span>
          ))}
          {SAMPLE_FILL.map((f, i) => (
            <span
              key={i}
              className="aspect-square rounded-[5px]"
              style={{ background: HEAT[heatLevel(f)] }}
            />
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-ink-muted">
          Darker days hit more of the target. Hit every goal on consecutive
          days and the streak grows.
        </p>
      </figure>
    </div>
  );
}
