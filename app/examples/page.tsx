"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { achievementRepo } from "@/lib/db";
import type { Achievement } from "@/lib/types";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ChipRow, PhoneTitle } from "@/components/ui/PhoneList";

/**
 * The examples bank: things you've actually done, written down once and reused
 * across applications and interviews.
 *
 * §7.37 (owner-picked direction "B", supersedes §7.24's 2×2 boxes): a guided
 * writer. Instead of four empty boxes at once, a stepper walks Situation →
 * Task → Action → Result with one plain question at a time, and the finished
 * answer builds live beside it with how long it takes to say. Story list on
 * the left; below `lg` the list opens a story full-screen with "All stories"
 * to go back.
 *
 * The STAR fields are optional. Most people have a handful of stories they can
 * tell but not in four neat parts, and demanding the structure up front is how
 * you end up with invented detail. Fill in what's true; leave the rest.
 *
 * Nothing here is AI-generated. It's a record of the user's own experience, so
 * there is deliberately no "write this for me" button — an invented metric in
 * an interview answer is worse than no metric. The hints and placeholders only
 * say what each part is for.
 */

type StarKey = keyof Pick<Achievement, "situation" | "task" | "action" | "result">;

const STEPS: {
  key: StarKey;
  label: string;
  letter: string;
  question: ReactNode;
  hint: string;
  placeholder: string;
  /** Stands in for an unwritten part in the live answer. */
  gap: string;
}[] = [
  {
    key: "situation",
    label: "Situation",
    letter: "S",
    question: "Where were you, and what was going on?",
    hint: "Set the scene in a sentence or two: the place, the team, the problem.",
    placeholder: "Second-year design unit, four of us, and the prototype kept failing its load test…",
    gap: "where you were",
  },
  {
    key: "task",
    label: "Task",
    letter: "T",
    question: "What was on you?",
    hint: "Your responsibility, not the team's: what you had to deliver, and by when.",
    placeholder: "I owned the mount design and had two weeks before the demo…",
    gap: "what was on you",
  },
  {
    key: "action",
    label: "Action",
    letter: "A",
    question: (
      <>
        What did <span className="text-accent">you</span> actually do?
      </>
    ),
    hint: "The steps you took, in order. Interviewers listen for “I”, not “we”.",
    placeholder: "I modelled three options, tested each one, and…",
    gap: "what you did",
  },
  {
    key: "result",
    label: "Result",
    letter: "R",
    question: "How did it turn out?",
    hint: "What changed because of you. A real number beats a guessed one; if it went wrong, say what you learned.",
    placeholder: "The mount passed at twice the load, and…",
    gap: "how it turned out",
  },
];

const splitTags = (raw: string) =>
  raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

/** Matches Tailwind's `lg` breakpoint, where the layout splits in two. */
const WIDE_QUERY = "(min-width: 1024px)";
function useIsWide(): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(WIDE_QUERY);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(WIDE_QUERY).matches,
    () => true,
  );
}

/** Spoken pace for an interview answer: ~150 words a minute. */
const WPM = 150;
/** Interviewers usually want an answer under two minutes. */
const TARGET_WORDS = WPM * 2;
const sayTime = (words: number) => {
  const s = Math.round((words / WPM) * 60);
  if (s < 60) return `~${Math.max(5, Math.round(s / 5) * 5)} s`;
  return `~${(s / 60).toFixed(1).replace(/\.0$/, "")} min`;
};
const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;
const asSentence = (t: string) => (/[.!?…]$/.test(t) ? t : `${t}.`);

const filledCount = (a: Partial<Achievement>) =>
  STEPS.filter((s) => a[s.key]?.trim()).length;
const storyWords = (a: Partial<Achievement>) =>
  wordCount(STEPS.map((s) => a[s.key] ?? "").join(" "));

export default function ExamplesPage() {
  const achievements = useLiveQuery(() => achievementRepo.list(), []);
  const isWide = useIsWide();
  const [draft, setDraft] = useState("");
  const [draftContext, setDraftContext] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  /** Phones: the "New story" sheet (§7.41). */
  const [adding, setAdding] = useState(false);

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of achievements ?? [])
      for (const t of a.skillTags ?? [])
        counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [achievements]);

  const visible = useMemo(() => {
    const list = [...(achievements ?? [])].sort((a, b) =>
      a.title.localeCompare(b.title),
    );
    return tagFilter
      ? list.filter((a) => (a.skillTags ?? []).includes(tagFilter))
      : list;
  }, [achievements, tagFilter]);

  // Desktop always shows one story; fall back to the first visible one when
  // nothing is picked or the filter hides the pick. Phones show the list
  // until a story is tapped.
  const selected =
    visible.find((a) => a.id === selectedId) ?? (isWide ? visible[0] : undefined);

  const add = async () => {
    const title = draft.trim();
    if (!title) return;
    const id = await achievementRepo.add({
      title,
      context: draftContext.trim() || undefined,
      skillTags: [],
    });
    setDraft("");
    setDraftContext("");
    setAdding(false);
    setTagFilter(null);
    setSelectedId(id);
  };

  const total = achievements?.length ?? 0;
  const ready = (achievements ?? []).filter((a) => filledCount(a) === STEPS.length).length;

  /* Phones: a picked story takes the whole page. */
  if (!isWide && selected) {
    return (
      <div className="mx-auto max-w-3xl p-5">
        <button
          onClick={() => setSelectedId(null)}
          className="mb-3 flex items-center gap-1.5 text-sm text-ink-muted transition-colors hover:text-ink"
        >
          <Chevron className="size-4 rotate-180" /> All stories
        </button>
        <StoryEditor key={selected.id} item={selected} allTags={allTags.map(([t]) => t)} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1600px] p-5 lg:px-8">
      {/* ── Phones (§7.41): large title, + opens the add sheet ───────── */}
      <PhoneTitle
        title="Examples"
        sub={
          total > 0
            ? `${total} ${total === 1 ? "story" : "stories"} · ${ready} ready to tell`
            : "Stories you can tell in any interview"
        }
        onAdd={() => setAdding(true)}
        addLabel="New story"
      />
      <BottomSheet open={adding} onClose={() => setAdding(false)} label="New story">
        <div className="px-5 pb-6">
          <p className="text-[17px] font-semibold">New story</p>
          <p className="mt-1 text-sm text-ink-muted">
            Name it now; you&apos;ll write it one part at a time.
          </p>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            placeholder="Cut wing-box mass by 12%"
            aria-label="What did you do?"
            className="mt-4 min-h-12 w-full rounded-xl border border-edge bg-bg px-3.5 text-base outline-none placeholder:text-ink-faint focus:border-accent-dim"
          />
          <input
            value={draftContext}
            onChange={(e) => setDraftContext(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && add()}
            placeholder="Where? Job, unit, club"
            aria-label="Where it happened"
            className="mt-2 min-h-12 w-full rounded-xl border border-edge bg-bg px-3.5 text-base outline-none placeholder:text-ink-faint focus:border-accent-dim"
          />
          <button
            onClick={() => void add()}
            disabled={!draft.trim()}
            className="mt-5 flex min-h-12 w-full items-center justify-center rounded-xl bg-accent text-[15px] font-semibold text-bg transition-colors active:bg-accent-strong disabled:opacity-40"
          >
            Add story
          </button>
        </div>
      </BottomSheet>

      {/* ── Header ────────────────────────────────────────────────── */}
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 max-md:hidden">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-accent">
            Your evidence
          </p>
          <h2 className="mt-0.5 text-2xl font-semibold tracking-tight">
            Examples
          </h2>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-ink-muted">
            Write each story once, one part at a time, and walk into the
            interview knowing exactly how it goes.
          </p>
        </div>
        {total > 0 && (
          <p className="flex flex-wrap gap-2 text-xs text-ink-muted">
            <Pill>
              <b className="font-semibold text-ink">{total}</b> {total === 1 ? "story" : "stories"}
            </Pill>
            <Pill>
              <b className="font-semibold text-accent">{ready}</b> ready to tell
            </Pill>
            {allTags.length > 0 && (
              <Pill>
                <b className="font-semibold text-ink">{allTags.length}</b>{" "}
                {allTags.length === 1 ? "skill" : "skills"} shown
              </Pill>
            )}
          </p>
        )}
      </div>

      {/* ── New story ─────────────────────────────────────────────── */}
      <div className="flex items-stretch overflow-hidden rounded-xl border border-edge bg-panel transition-colors focus-within:border-accent-dim max-md:hidden">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder="New story: what did you do?"
          aria-label="Story title"
          className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm outline-none placeholder:text-ink-faint"
        />
        <span aria-hidden className="my-2.5 w-px bg-edge max-sm:hidden" />
        <input
          value={draftContext}
          onChange={(e) => setDraftContext(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder="Where? job, unit, club…"
          aria-label="Where it happened"
          className="bg-transparent px-4 py-3 text-sm outline-none placeholder:text-ink-faint sm:w-60 max-sm:border-t max-sm:border-edge"
        />
        <div className="p-1.5 max-sm:pt-0">
          <button
            onClick={add}
            disabled={!draft.trim()}
            className="h-full w-full rounded-lg bg-accent px-5 py-2 text-sm font-semibold text-bg transition-[background-color,opacity] hover:bg-accent-strong disabled:opacity-35"
          >
            Add story
          </button>
        </div>
      </div>

      {/* ── Skill filter ──────────────────────────────────────────── */}
      {allTags.length > 0 && (
        <ChipRow
          label="Filter by skill"
          className="mt-4 md:hidden"
          value={tagFilter ?? ""}
          onChange={(v) => setTagFilter(v === "" ? null : v)}
          options={[
            { value: "", label: "All", count: total },
            ...allTags.map(([tag, n]) => ({ value: tag, label: tag, count: n })),
          ]}
        />
      )}
      {allTags.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5 max-md:hidden">
          <TagChip active={tagFilter === null} onClick={() => setTagFilter(null)}>
            All · {total}
          </TagChip>
          {allTags.map(([tag, n]) => (
            <TagChip
              key={tag}
              active={tagFilter === tag}
              onClick={() => setTagFilter(tag === tagFilter ? null : tag)}
            >
              {tag} · {n}
            </TagChip>
          ))}
        </div>
      )}

      {/* ── Board ─────────────────────────────────────────────────── */}
      {achievements === undefined ? (
        // Still reading storage: placeholders, not the "start your first
        // story" screen, which flashed for people who already have stories.
        <div aria-hidden className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
          <div className="space-y-2">
            <div className="h-24 animate-pulse-soft rounded-xl border border-edge bg-panel" />
            <div className="h-24 animate-pulse-soft rounded-xl border border-edge bg-panel" />
          </div>
          <div className="h-96 animate-pulse-soft rounded-2xl border border-edge bg-panel max-lg:hidden" />
        </div>
      ) : total === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-edge-strong p-8 text-center">
          <p className="text-base font-semibold">Start with your best story</p>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">
            The one you&apos;d mention first in an interview. A title is enough
            for now; this page walks you through the rest, one part at a time.
          </p>
          <StoryIdeas wide className="mx-auto mt-5 max-w-md text-left" />
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
          <div className="space-y-2.5">
            <ul className="space-y-2">
              {visible.map((a) => (
                <li key={a.id}>
                  <StoryCard
                    item={a}
                    selected={isWide && selected?.id === a.id}
                    onSelect={() => setSelectedId(a.id)}
                  />
                </li>
              ))}
              {visible.length === 0 && (
                <li className="rounded-xl border border-dashed border-edge p-6 text-center text-xs text-ink-faint">
                  No stories show “{tagFilter}” yet.
                </li>
              )}
            </ul>
            {total < 6 && !tagFilter && <StoryIdeas />}
          </div>

          {isWide && selected && (
            <div className="sticky top-5 rounded-2xl border border-edge bg-panel p-6">
              <StoryEditor key={selected.id} item={selected} allTags={allTags.map(([t]) => t)} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Pieces ─────────────────────────────────────────────────────────── */

function Pill({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full border border-edge bg-panel px-3 py-1">{children}</span>
  );
}

function Chevron({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`${className} fill-none stroke-current`} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}

function Check({ className = "size-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`${className} fill-none stroke-current`} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

function TagChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
        active
          ? "border-accent-dim bg-accent-dim text-accent-strong"
          : "border-edge-strong text-ink-muted hover:border-accent hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

/** Four segments, one per STAR part, lit when that part is written. */
function StarBar({ item, className = "" }: { item: Partial<Achievement>; className?: string }) {
  return (
    <span className={`flex gap-1 ${className}`} aria-hidden>
      {STEPS.map((s) => (
        <span
          key={s.key}
          className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
            item[s.key]?.trim() ? "bg-accent" : "bg-edge-strong"
          }`}
        />
      ))}
    </span>
  );
}

function StoryCard({
  item,
  selected,
  onSelect,
}: {
  item: Achievement;
  selected: boolean;
  onSelect: () => void;
}) {
  const filled = filledCount(item);
  const words = storyWords(item);
  return (
    <button
      onClick={onSelect}
      aria-current={selected ? "true" : undefined}
      className={`group block w-full rounded-xl border p-3.5 text-left transition-colors ${
        selected
          ? "border-accent-dim bg-raised"
          : "border-edge bg-panel hover:border-edge-strong hover:bg-raised"
      }`}
    >
      <span className="flex items-start gap-2">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{item.title}</span>
          {item.context && (
            <span className="block truncate text-xs text-ink-muted">{item.context}</span>
          )}
        </span>
        <Chevron
          className={`mt-0.5 size-4 shrink-0 transition-colors lg:hidden ${
            selected ? "text-accent" : "text-ink-faint"
          }`}
        />
      </span>
      <span className="mt-3 flex items-center gap-2.5">
        <StarBar item={item} className="w-20" />
        <span className="font-mono text-[10px] text-ink-faint">
          {filled === STEPS.length ? (
            <span className="text-accent">ready to tell</span>
          ) : (
            `${filled}/4`
          )}
          {words > 0 && ` · ${sayTime(words)}`}
        </span>
      </span>
      {(item.skillTags ?? []).length > 0 && (
        <span className="mt-2.5 flex flex-wrap gap-1">
          {item.skillTags.slice(0, 3).map((t) => (
            <span key={t} className="rounded-full bg-accent-dim px-2 py-0.5 text-[11px] text-accent-strong">
              {t}
            </span>
          ))}
          {item.skillTags.length > 3 && (
            <span className="px-1 py-0.5 text-[11px] text-ink-faint">+{item.skillTags.length - 3}</span>
          )}
        </span>
      )}
    </button>
  );
}

/** What a full set of interview stories usually covers. Prompts only. */
function StoryIdeas({ className = "", wide = false }: { className?: string; wide?: boolean }) {
  return (
    <div className={`rounded-xl border border-dashed border-edge p-4 ${className}`}>
      <p className="text-xs font-medium text-ink-muted">
        Most interviews are covered by four to six stories:
      </p>
      <ul className={`mt-2 grid gap-x-3 gap-y-1.5 text-xs text-ink-faint ${wide ? "grid-cols-2" : "grid-cols-1 max-lg:grid-cols-2"}`}>
        {[
          "A team win",
          "A disagreement you sorted out",
          "Something that went wrong",
          "A tight deadline",
          "Leading without the title",
          "Learning something fast",
        ].map((t) => (
          <li key={t} className="flex items-center gap-1.5">
            <span aria-hidden className="size-1 shrink-0 rounded-full bg-sage" />
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The selected story, written one STAR part at a time.
 *
 * Text is held locally so the live answer follows along as you type; a part
 * saves when you leave it (blur, or moving to another step) and anything
 * unsaved is flushed on unmount, so picking another story never drops a
 * half-written part. Ctrl/⌘ + Enter moves to the next part.
 */
function StoryEditor({ item, allTags }: { item: Achievement; allTags: string[] }) {
  const [vals, setVals] = useState<Record<StarKey, string>>(() => ({
    situation: item.situation ?? "",
    task: item.task ?? "",
    action: item.action ?? "",
    result: item.result ?? "",
  }));
  // Open on the first part still to write.
  const [step, setStep] = useState(() => {
    const i = STEPS.findIndex((s) => !item[s.key]?.trim());
    return i === -1 ? 0 : i;
  });
  const [copied, setCopied] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  const userMoved = useRef(false);

  const latest = useRef({ vals, item });
  useEffect(() => {
    latest.current = { vals, item };
  }, [vals, item]);

  const saveField = (key: StarKey, raw: string, current: Achievement) => {
    const next = raw.trim();
    if (next !== (current[key] ?? "").trim())
      void achievementRepo.update(current.id, { [key]: next || undefined });
  };

  useEffect(
    () => () => {
      const { vals: v, item: it } = latest.current;
      for (const s of STEPS) saveField(s.key, v[s.key], it);
    },
    [],
  );

  // Focus the writing area when the user changes part — not on first load,
  // which would pop the phone keyboard just for opening a story.
  useEffect(() => {
    if (userMoved.current) area.current?.focus({ preventScroll: true });
  }, [step]);

  const goTo = (i: number) => {
    if (i < 0 || i >= STEPS.length || i === step) return;
    saveField(STEPS[step].key, vals[STEPS[step].key], item);
    userMoved.current = true;
    setStep(i);
  };

  const current = STEPS[step];
  const merged = { ...item, ...vals };
  const words = storyWords(merged);
  const story = STEPS.map((s) => vals[s.key].trim())
    .filter(Boolean)
    .map(asSentence)
    .join(" ");
  const missing = STEPS.filter((s) => !vals[s.key].trim()).map((s) => s.label);
  const partWords = wordCount(vals[current.key]);
  const over = words > TARGET_WORDS;

  return (
    <div>
      {/* ── Title ───────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-xl font-semibold tracking-tight">{item.title}</h3>
          {item.context && <p className="mt-0.5 text-sm text-ink-muted">{item.context}</p>}
        </div>
        <span className="rounded-full border border-edge px-3 py-1 font-mono text-[11px] text-ink-muted">
          {words > 0 ? `${sayTime(words)} to say` : "not started"}
        </span>
      </div>

      {/* ── Stepper ─────────────────────────────────────────────── */}
      <ol className="mt-5 grid grid-cols-4 gap-1.5" aria-label="Story parts">
        {STEPS.map((s, i) => {
          const done = Boolean(vals[s.key].trim());
          const active = i === step;
          return (
            <li key={s.key}>
              <button
                onClick={() => goTo(i)}
                aria-current={active ? "step" : undefined}
                className={`flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors max-sm:flex-col max-sm:gap-1 max-sm:px-1 ${
                  active
                    ? "border-accent bg-accent text-bg"
                    : done
                      ? "border-accent/30 bg-accent-dim text-accent-strong hover:border-accent/60"
                      : "border-edge text-ink-muted hover:border-edge-strong hover:text-ink"
                }`}
              >
                <span
                  className={`grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${
                    active ? "bg-bg/15" : done ? "bg-accent/20" : "bg-raised"
                  }`}
                >
                  {done && !active ? <Check className="size-3" /> : s.letter}
                </span>
                <span className="truncate max-sm:text-[11px]">{s.label}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        {/* ── Writing ───────────────────────────────────────────── */}
        <div key={current.key} className="animate-fade-in">
          <p className="font-mono text-[10px] uppercase tracking-widest text-ink-faint">
            Part {step + 1} of 4 · {current.label}
          </p>
          <label htmlFor="star-part" className="mt-1.5 block text-xl leading-snug font-semibold tracking-tight">
            {current.question}
          </label>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{current.hint}</p>
          <textarea
            id="star-part"
            ref={area}
            value={vals[current.key]}
            rows={7}
            placeholder={current.placeholder}
            onChange={(e) => setVals((v) => ({ ...v, [current.key]: e.target.value }))}
            onBlur={(e) => saveField(current.key, e.target.value, item)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                goTo(step + 1);
              }
            }}
            className="mt-4 w-full resize-y rounded-xl border border-edge bg-surface px-4 py-3.5 text-[15px] leading-7 outline-none transition-colors placeholder:text-ink-faint/70 focus:border-accent-dim"
          />
          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={() => goTo(step - 1)}
              disabled={step === 0}
              className="flex items-center gap-1 rounded-lg border border-edge-strong px-3.5 py-2 text-sm text-ink-muted transition-colors hover:border-ink-faint hover:text-ink disabled:invisible"
            >
              <Chevron className="size-4 rotate-180" /> {step > 0 && STEPS[step - 1].label}
            </button>
            <span className="flex-1 text-center font-mono text-[10px] text-ink-faint max-sm:hidden">
              {partWords > 0 ? `${partWords} words` : ""}
            </span>
            {step < STEPS.length - 1 ? (
              <button
                onClick={() => goTo(step + 1)}
                className="ml-auto flex items-center gap-1 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-bg transition-colors hover:bg-accent-strong"
              >
                Next: {STEPS[step + 1].label} <Chevron className="size-4" />
              </button>
            ) : (
              <span className="ml-auto text-sm text-ink-muted">
                {missing.length === 0 ? "All four parts written" : `Still to write: ${missing.join(", ")}`}
              </span>
            )}
          </div>
          <p className="mt-2 text-right font-mono text-[10px] text-ink-faint max-md:hidden">
            Ctrl / ⌘ + Enter for the next part
          </p>
        </div>

        {/* ── The answer, live ──────────────────────────────────── */}
        <aside className="self-start rounded-xl border border-edge bg-surface p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-[10px] uppercase tracking-widest text-ink-faint">
              Your answer so far
            </p>
            <button
              onClick={() => {
                if (!story) return;
                void navigator.clipboard?.writeText(story).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                });
              }}
              disabled={!story}
              className="rounded-md border border-edge-strong px-2.5 py-1 text-xs text-ink-muted transition-colors hover:border-accent hover:text-ink disabled:opacity-40"
            >
              {copied ? "Copied" : "Copy"}
            </button>
          </div>

          <p className="mt-3 text-sm leading-7">
            {STEPS.map((s, i) => {
              const text = vals[s.key].trim();
              const here = i === step;
              return (
                <span key={s.key}>
                  {/* Plain clickable text, not <button>: buttons get a 44px
                      minimum on phones, which would break the paragraph.
                      The stepper above is the keyboard route to each part. */}
                  {text ? (
                    <span
                      onClick={() => goTo(i)}
                      className={`cursor-pointer rounded-sm transition-colors [box-decoration-break:clone] ${
                        here ? "bg-accent-dim text-ink" : "text-ink/85 hover:text-ink"
                      }`}
                    >
                      {asSentence(text)}
                    </span>
                  ) : (
                    <span
                      onClick={() => goTo(i)}
                      className={`cursor-pointer italic transition-colors ${
                        here ? "text-accent" : "text-ink-faint hover:text-ink-muted"
                      }`}
                    >
                      …{s.gap}…
                    </span>
                  )}
                  {i < STEPS.length - 1 && " "}
                </span>
              );
            })}
          </p>

          <div className="mt-5">
            <div className="flex items-baseline justify-between font-mono text-[10px] text-ink-faint">
              <span className="uppercase tracking-widest">Spoken length</span>
              <span className={over ? "text-warn" : ""}>
                {words > 0 ? `${sayTime(words)} of 2 min` : "0 of 2 min"}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-raised">
              <div
                className={`h-full rounded-full transition-[width] duration-500 ease-out ${over ? "bg-warn" : "bg-accent"}`}
                style={{ width: `${Math.min(100, (words / TARGET_WORDS) * 100)}%` }}
              />
            </div>
            {over && (
              <p className="mt-2 text-xs text-warn">
                Over two minutes out loud. Interviewers usually want under two, so trim the Situation first.
              </p>
            )}
          </div>
        </aside>
      </div>

      {/* ── Skills and evidence ─────────────────────────────────── */}
      <div className="mt-6 grid gap-5 border-t border-edge pt-5 md:grid-cols-2">
        <SkillEditor item={item} allTags={allTags} />
        <label className="block">
          <span className="text-sm font-medium">Evidence</span>
          <span className="mt-0.5 block text-xs text-ink-muted">A link, a report, or someone who saw it.</span>
          <input
            key={`${item.id}:evidence`}
            defaultValue={item.evidence ?? ""}
            placeholder="github.com/… · unit report · supervisor's name"
            onBlur={(e) => {
              const next = e.target.value.trim();
              if (next !== (item.evidence ?? "").trim())
                void achievementRepo.update(item.id, { evidence: next || undefined });
            }}
            className="mt-2 w-full rounded-lg border border-edge bg-surface px-3 py-2 text-sm outline-none transition-colors placeholder:text-ink-faint focus:border-accent-dim"
          />
        </label>
      </div>

      <div className="mt-5 flex justify-end">
        <button
          onClick={() => void achievementRepo.removeWithUndo(item.id)}
          className="text-xs text-ink-faint transition-colors hover:text-danger"
        >
          Delete this story
        </button>
      </div>
    </div>
  );
}

/** Skill tags as chips: type and press Enter (or a comma) to add one. */
function SkillEditor({ item, allTags }: { item: Achievement; allTags: string[] }) {
  const tags = item.skillTags ?? [];
  const [text, setText] = useState("");
  const save = (next: string[]) => {
    const uniq = [...new Set(next)];
    if (uniq.join("|") !== tags.join("|"))
      void achievementRepo.update(item.id, { skillTags: uniq });
  };
  const commit = () => {
    const add = splitTags(text);
    if (add.length) save([...tags, ...add]);
    setText("");
  };
  const suggestions = allTags.filter((t) => !tags.includes(t)).slice(0, 6);

  return (
    <div>
      <span className="text-sm font-medium">Skills it shows</span>
      <span className="mt-0.5 block text-xs text-ink-muted">So you can find the right story fast.</span>
      <div className="mt-2 flex flex-wrap items-center gap-1.5 rounded-lg border border-edge bg-surface px-2 py-1.5 transition-colors focus-within:border-accent-dim">
        {tags.map((t) => (
          <span key={t} className="flex items-center gap-1 rounded-full bg-accent-dim py-0.5 pr-1 pl-2.5 text-xs text-accent-strong">
            {t}
            <button
              onClick={() => save(tags.filter((x) => x !== t))}
              aria-label={`Remove ${t}`}
              className="grid size-4 place-items-center rounded-full text-accent-strong/70 transition-colors hover:bg-accent/20 hover:text-accent-strong"
            >
              <svg viewBox="0 0 24 24" aria-hidden className="size-2.5 fill-none stroke-current" strokeWidth={3} strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </span>
        ))}
        <input
          value={text}
          onChange={(e) => {
            const v = e.target.value;
            if (v.endsWith(",")) {
              const add = splitTags(v);
              if (add.length) save([...tags, ...add]);
              setText("");
            } else setText(v);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            } else if (e.key === "Backspace" && !text && tags.length) {
              save(tags.slice(0, -1));
            }
          }}
          onBlur={commit}
          placeholder={tags.length ? "Add another…" : "teamwork, CAD, problem solving"}
          aria-label="Add a skill"
          className="min-w-32 flex-1 bg-transparent px-1 py-1 text-sm outline-none placeholder:text-ink-faint"
        />
      </div>
      {suggestions.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-ink-faint">From your other stories:</span>
          {suggestions.map((t) => (
            <button
              key={t}
              onClick={() => save([...tags, t])}
              className="rounded-full border border-dashed border-edge-strong px-2 py-0.5 text-[11px] text-ink-muted transition-colors hover:border-accent hover:text-ink"
            >
              + {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
