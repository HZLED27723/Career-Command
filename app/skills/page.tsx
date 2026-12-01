"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { skillRepo } from "@/lib/db";
import type { RoleTrack, Skill, SkillCategory, SkillStatus } from "@/lib/types";
import { useTracks } from "@/lib/tracks";
import { ScrollFade } from "@/components/ui/ScrollFade";
import { BottomSheet } from "@/components/ui/BottomSheet";

const CATEGORIES: SkillCategory[] = [
  "engineering",
  "software",
  "fabrication",
  "interpersonal",
  "other",
];

const CATEGORY_META: Record<
  SkillCategory,
  { label: string; code: string; text: string; dot: string }
> = {
  engineering: {
    label: "Engineering & analysis",
    code: "ENG",
    text: "text-info",
    dot: "bg-info",
  },
  software: {
    label: "Software & programming",
    code: "SFT",
    text: "text-ok",
    dot: "bg-ok",
  },
  fabrication: {
    label: "Workshop & fabrication",
    code: "FAB",
    text: "text-warn",
    dot: "bg-warn",
  },
  interpersonal: {
    label: "Interpersonal & service",
    code: "INT",
    text: "text-accent",
    dot: "bg-accent",
  },
  other: {
    label: "Other",
    code: "OTH",
    text: "text-ink-faint",
    dot: "bg-ink-faint",
  },
};

/** The growth pipeline, in display order: what you have → what's next. */
const SECTIONS: {
  status: SkillStatus;
  label: string;
  hint: string;
  dot: string;
}[] = [
  {
    status: "have",
    label: "Current skill set",
    hint: "what you can do today",
    dot: "bg-ok",
  },
  {
    status: "developing",
    label: "In development",
    hint: "actively building now",
    dot: "bg-warn",
  },
  {
    status: "target",
    label: "Future targets",
    hint: "skills you want to acquire",
    dot: "bg-info",
  },
];

const NOTE_PLACEHOLDER: Record<SkillStatus, string> = {
  have: "evidence — where you've used it…",
  developing: "how you're building it…",
  target: "why it matters + how you'll get it…",
};

/** Sensible starting proficiency when a skill enters each status. */
const DEFAULT_LEVEL: Record<SkillStatus, number> = {
  have: 3,
  developing: 1,
  target: 0,
};

/**
 * Optional example skills — suggestions, not anyone's records. Each is tagged
 * with the tracks it suits so someone working retail isn't offered a CAD
 * pipeline, and the set shown follows the tracks chosen in onboarding.
 */
const STARTER_SKILLS: {
  name: string;
  category: SkillCategory;
  status: SkillStatus;
  level: number;
  note?: string;
  tracks: RoleTrack[];
}[] = [
  { name: "SolidWorks (CAD)", category: "engineering", status: "have", level: 4, tracks: ["engineering"] },
  { name: "Engineering drawings", category: "engineering", status: "have", level: 3, tracks: ["engineering"] },
  { name: "MATLAB", category: "software", status: "have", level: 3, tracks: ["engineering"] },
  { name: "Python", category: "software", status: "have", level: 3, tracks: ["engineering"] },
  { name: "Microsoft Excel", category: "software", status: "have", level: 4, tracks: ["engineering", "retail"] },
  { name: "3D printing (FDM)", category: "fabrication", status: "have", level: 4, tracks: ["engineering"] },
  { name: "Workshop hand tools", category: "fabrication", status: "have", level: 3, tracks: ["engineering"] },
  { name: "Customer service", category: "interpersonal", status: "have", level: 4, tracks: ["retail", "hospitality"] },
  { name: "Cash handling & POS", category: "interpersonal", status: "have", level: 3, tracks: ["retail", "hospitality"] },
  { name: "Stock control & merchandising", category: "interpersonal", status: "have", level: 3, tracks: ["retail"] },
  { name: "Working a busy service period", category: "interpersonal", status: "have", level: 3, tracks: ["hospitality"] },
  {
    name: "Teamwork under pressure",
    category: "interpersonal",
    status: "have",
    level: 4,
    tracks: ["engineering", "retail", "hospitality"],
  },
  {
    name: "FEA / simulation",
    category: "engineering",
    status: "developing",
    level: 1,
    note: "coursework + practice models",
    tracks: ["engineering"],
  },
  {
    name: "Drivetrain design",
    category: "engineering",
    status: "target",
    level: 0,
    note: "via the 15:1 cycloidal drive holiday build",
    tracks: ["engineering"],
  },
  {
    name: "GD&T / tolerancing",
    category: "engineering",
    status: "target",
    level: 0,
    note: "reading + applying real manufacturing drawings",
    tracks: ["engineering"],
  },
  { name: "CNC machining", category: "fabrication", status: "target", level: 0, tracks: ["engineering"] },
  { name: "Welding (MIG/TIG)", category: "fabrication", status: "target", level: 0, tracks: ["engineering"] },
  {
    name: "Arduino & embedded control",
    category: "software",
    status: "target",
    level: 0,
    note: "mechatronics portfolio projects",
    tracks: ["engineering"],
  },
  {
    name: "Barista skills",
    category: "interpersonal",
    status: "target",
    level: 0,
    tracks: ["hospitality"],
  },
  {
    name: "Opening / closing a store",
    category: "interpersonal",
    status: "target",
    level: 0,
    tracks: ["retail"],
  },
];

const categoryOrder = (c: SkillCategory) => CATEGORIES.indexOf(c);

/** Category names short enough for chips and pickers on a phone. */
const CATEGORY_SHORT: Record<SkillCategory, string> = {
  engineering: "Engineering",
  software: "Software",
  fabrication: "Workshop",
  interpersonal: "People",
  other: "Other",
};

/** A word for each proficiency step, so the level says something. */
const LEVEL_WORD = ["Not started", "Beginner", "Basic", "Capable", "Confident", "Expert"];

/** The three stages as the user says them, in the order they're chosen. */
const STAGE_CHOICES: { status: SkillStatus; label: string }[] = [
  { status: "target", label: "Want it" },
  { status: "developing", label: "Building it" },
  { status: "have", label: "Have it" },
];

const LIST_LABEL: Record<SkillStatus, string> = {
  have: "Current",
  developing: "Developing",
  target: "Targets",
};

const NOTE_LABEL: Record<SkillStatus, string> = {
  have: "Evidence",
  developing: "Progress",
  target: "Why it matters and the plan",
};

/** Matches Tailwind's `lg` breakpoint, where the editor becomes a side panel. */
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

/**
 * Skills, native-list style (§7.40 — owner picked mockup "A" and its
 * clickable prototype, 2026-12-02).
 *
 * A big title with a one-line summary, search, one row of category chips,
 * then three grouped lists (Current, Developing, Targets) of plain rows:
 * category tag, name, five level dots (or "Planned"). Tapping a row opens
 * the skill: a bottom sheet on phones, a side panel on desktop. There you
 * rename it, pick its stage (Want it / Building it / Have it), set the level,
 * write the evidence or plan, take the next step, or delete it (with Undo).
 * Same data as ever; nothing about storage changed.
 */
export default function SkillsPage() {
  const { tracks, ready: tracksReady } = useTracks();
  const skills = useLiveQuery(() => skillRepo.list(), []);
  const isWide = useIsWide();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<SkillCategory | "all">("all");
  /** The skill being edited, or "new" for the add form. */
  const [selected, setSelected] = useState<number | "new" | null>(null);
  /** Phones: whether the sheet is up. Kept apart from `selected` so the
   *  content stays put while the sheet slides away. */
  const [sheetOpen, setSheetOpen] = useState(false);

  const query = q.trim().toLowerCase();
  const grouped = useMemo(() => {
    const byStatus = new Map<SkillStatus, Skill[]>(SECTIONS.map((s) => [s.status, []]));
    for (const s of skills ?? []) {
      if (filter !== "all" && s.category !== filter) continue;
      if (query && !s.name.toLowerCase().includes(query)) continue;
      byStatus.get(s.status)?.push(s);
    }
    for (const list of byStatus.values())
      list.sort(
        (a, b) =>
          categoryOrder(a.category) - categoryOrder(b.category) ||
          a.name.localeCompare(b.name),
      );
    return byStatus;
  }, [skills, filter, query]);

  const total = skills?.length ?? 0;
  const countOf = (status: SkillStatus) => (skills ?? []).filter((s) => s.status === status).length;
  const categoriesInUse = CATEGORIES.filter((c) => (skills ?? []).some((s) => s.category === c));

  /** Only the examples that match the tracks this person actually works in. */
  const starterForTracks = useMemo(
    () =>
      STARTER_SKILLS.filter((s) => s.tracks.some((t) => tracks.includes(t))).map((s) => ({
        name: s.name,
        category: s.category,
        status: s.status,
        level: s.level,
        note: s.note,
      })),
    [tracks],
  );

  const open = (id: number | "new") => {
    setSelected(id);
    if (!isWide) setSheetOpen(true);
  };

  // Desktop always shows something in the panel: the pick, else the first skill.
  const firstId = SECTIONS.map((s) => grouped.get(s.status)?.[0]?.id).find((id) => id !== undefined);
  const panelId = selected === "new" ? "new" : (skills ?? []).some((s) => s.id === selected) ? selected : firstId ?? null;
  const editing = typeof panelId === "number" ? (skills ?? []).find((s) => s.id === panelId) : undefined;

  const editor =
    panelId === "new" ? (
      <AddSkillForm
        key="new"
        onCancel={() => (isWide ? setSelected(null) : setSheetOpen(false))}
        onAdded={(id) => setSelected(id)}
      />
    ) : editing ? (
      <SkillEditor
        key={editing.id}
        skill={editing}
        onDeleted={() => {
          setSelected(null);
          setSheetOpen(false);
        }}
      />
    ) : null;

  return (
    <div className="mx-auto max-w-6xl p-5 lg:px-8">
      {/* ── Title ─────────────────────────────────────────────────── */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 data-page-title className="text-[28px] leading-tight font-bold tracking-[-0.02em]">
            Skills
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            {total > 0
              ? `${countOf("have")} current · ${countOf("developing")} developing · ${countOf("target")} ${countOf("target") === 1 ? "target" : "targets"}`
              : "What you can do, and what you're building next"}
          </p>
        </div>
        {total > 0 && (
          <button
            onClick={() => open("new")}
            aria-label="Add a skill"
            className="flex shrink-0 items-center gap-1.5 rounded-full bg-accent-dim px-3.5 py-2 text-sm font-semibold text-accent-strong transition-colors hover:bg-accent hover:text-bg max-lg:size-11 max-lg:justify-center max-lg:p-0"
          >
            <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-none stroke-current" strokeWidth={2.25} strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span className="max-lg:hidden">Add skill</span>
          </button>
        )}
      </div>

      {skills === undefined ? (
        <div aria-hidden className="mt-5 space-y-3">
          <div className="h-10 animate-pulse-soft rounded-xl bg-panel" />
          <div className="h-64 animate-pulse-soft rounded-xl border border-edge bg-panel lg:w-[26rem]" />
        </div>
      ) : total === 0 ? (
        <EmptyState
          onAdd={() => open("new")}
          onLoad={() => skillRepo.bulkAdd(starterForTracks)}
          exampleCount={starterForTracks.length}
          ready={tracksReady}
        />
      ) : (
        <div className="mt-5 grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
          <div>
            {/* ── Search + categories ───────────────────────────── */}
            <label className="flex items-center gap-2 rounded-xl bg-raised px-3 text-ink-faint focus-within:ring-1 focus-within:ring-accent-dim">
              <svg viewBox="0 0 24 24" aria-hidden className="size-4 shrink-0 fill-none stroke-current" strokeWidth={2} strokeLinecap="round">
                <circle cx="11" cy="11" r="6.5" />
                <path d="M20 20l-4.2-4.2" />
              </svg>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search skills"
                aria-label="Search skills"
                type="search"
                className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-ink outline-none placeholder:text-ink-faint"
              />
            </label>
            {categoriesInUse.length > 1 && (
              <ScrollFade className="mt-3 flex gap-1.5">
                {(["all", ...categoriesInUse] as const).map((c) => (
                  <button
                    key={c}
                    onClick={() => setFilter(c)}
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm whitespace-nowrap transition-colors ${
                      filter === c
                        ? "border-accent bg-accent font-medium text-bg"
                        : "border-edge bg-surface text-ink-muted hover:border-edge-strong hover:text-ink"
                    }`}
                  >
                    {c === "all" ? "All" : CATEGORY_SHORT[c]}
                  </button>
                ))}
              </ScrollFade>
            )}

            {/* ── The three lists ───────────────────────────────── */}
            {SECTIONS.map((section) => {
              const list = grouped.get(section.status) ?? [];
              return (
                <section key={section.status} aria-label={LIST_LABEL[section.status]} className="mt-5">
                  <div className="flex items-baseline justify-between px-1 pb-1.5 text-xs tracking-wide text-ink-faint uppercase">
                    <span>{LIST_LABEL[section.status]}</span>
                    <span className="font-mono">{list.length}</span>
                  </div>
                  <div className="overflow-hidden rounded-xl border border-edge bg-surface">
                    {list.length === 0 ? (
                      <p className="px-4 py-4 text-center text-sm text-ink-faint">
                        {query
                          ? "No matches"
                          : section.status === "target"
                            ? "Nothing planned yet. Tap + to add a skill you want."
                            : section.status === "developing"
                              ? "Nothing in progress."
                              : "Nothing here yet."}
                      </p>
                    ) : (
                      <ul className="divide-y divide-edge">
                        {list.map((s) => (
                          <li key={s.id}>
                            <SkillRow
                              skill={s}
                              selected={isWide && panelId === s.id}
                              onOpen={() => open(s.id)}
                            />
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </section>
              );
            })}
          </div>

          {/* ── Desktop: the editor beside the list ─────────────── */}
          {isWide && editor && (
            <div className="sticky top-5 rounded-2xl border border-edge bg-panel p-6">{editor}</div>
          )}
        </div>
      )}

      {/* ── Phones: the editor in a sheet ───────────────────────── */}
      {!isWide && (
        <BottomSheet
          open={sheetOpen && Boolean(editor)}
          onClose={() => setSheetOpen(false)}
          label={selected === "new" ? "Add a skill" : "Skill"}
          hideFrom="lg:hidden"
          header={
            <div className="flex items-center justify-end">
              <button
                onClick={() => setSheetOpen(false)}
                className="text-[15px] font-semibold text-accent"
              >
                Done
              </button>
            </div>
          }
        >
          <div className="px-5 pb-2">{editor}</div>
        </BottomSheet>
      )}
    </div>
  );
}

/* ── Pieces ─────────────────────────────────────────────────────────── */

function CategoryTag({ category }: { category: SkillCategory }) {
  const meta = CATEGORY_META[category];
  return (
    <span
      title={meta.label}
      className={`shrink-0 rounded-md bg-raised px-1.5 py-0.5 font-mono text-[11px] font-semibold ${meta.text}`}
    >
      {meta.code}
    </span>
  );
}

function Dots({ level }: { level: number }) {
  return (
    <span className="flex shrink-0 gap-1" aria-label={`${LEVEL_WORD[level]}, ${level} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span key={n} className={`size-[7px] rounded-full ${n <= level ? "bg-accent" : "bg-edge-strong"}`} />
      ))}
    </span>
  );
}

function SkillRow({
  skill,
  selected,
  onOpen,
}: {
  skill: Skill;
  selected: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      onClick={onOpen}
      aria-current={selected ? "true" : undefined}
      className={`flex w-full items-center gap-2.5 px-3.5 py-3 text-left transition-colors ${
        selected ? "bg-accent-dim" : "hover:bg-raised active:bg-raised"
      }`}
    >
      <CategoryTag category={skill.category} />
      <span className="min-w-0 flex-1 truncate text-[15px]">{skill.name}</span>
      {skill.status === "target" ? (
        <span className="shrink-0 text-xs text-info">Planned</span>
      ) : (
        <Dots level={skill.level} />
      )}
      <svg viewBox="0 0 24 24" aria-hidden className="size-4 shrink-0 fill-none stroke-ink-faint" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 6l6 6-6 6" />
      </svg>
    </button>
  );
}

/** Three-way switch: Want it / Building it / Have it. */
function StagePicker({ value, onChange }: { value: SkillStatus; onChange: (s: SkillStatus) => void }) {
  return (
    <div role="radiogroup" aria-label="Stage" className="grid grid-cols-3 gap-1 rounded-xl bg-raised p-1">
      {STAGE_CHOICES.map((c) => (
        <button
          key={c.status}
          role="radio"
          aria-checked={value === c.status}
          onClick={() => onChange(c.status)}
          className={`rounded-lg py-2 text-sm transition-colors ${
            value === c.status
              ? "bg-surface font-semibold text-ink shadow-[0_1px_2px_rgba(0,0,0,0.12)]"
              : "text-ink-muted hover:text-ink"
          }`}
        >
          {c.label}
        </button>
      ))}
    </div>
  );
}

const FieldLabel = ({ children }: { children: ReactNode }) => (
  <p className="mt-5 mb-2 text-xs tracking-wide text-ink-faint uppercase">{children}</p>
);

/**
 * One skill, editable. Name and note save as you leave them (the note also
 * saves while you pause typing, so closing the sheet never loses it); stage
 * and level save on tap.
 */
function SkillEditor({ skill, onDeleted }: { skill: Skill; onDeleted: () => void }) {
  const [note, setNote] = useState(skill.note ?? "");
  const timer = useRef<number | undefined>(undefined);
  const latest = useRef({ note, skill });
  useEffect(() => {
    latest.current = { note, skill };
  }, [note, skill]);

  const saveNote = (value: string, current: Skill) => {
    const next = value.trim();
    if (next !== (current.note ?? "").trim())
      void skillRepo.update(current.id, { note: next || undefined });
  };
  // Flush on the way out (another skill picked, sheet content swapped).
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      saveNote(latest.current.note, latest.current.skill);
    },
    [],
  );

  const setStage = (status: SkillStatus) => {
    if (status === skill.status) return;
    void skillRepo.update(skill.id, {
      status,
      level: status === "target" ? skill.level : Math.max(skill.level, 1),
    });
  };

  return (
    <div>
      <div className="flex items-center gap-2">
        <CategoryTag category={skill.category} />
        <select
          value={skill.category}
          onChange={(e) => void skillRepo.update(skill.id, { category: e.target.value as SkillCategory })}
          aria-label="Category"
          className="cursor-pointer rounded-md bg-transparent text-sm text-ink-muted outline-none hover:text-ink"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_META[c].label}
            </option>
          ))}
        </select>
      </div>

      <input
        key={`${skill.id}:${skill.name}`}
        defaultValue={skill.name}
        onBlur={(e) => {
          const name = e.target.value.trim();
          if (name && name !== skill.name) void skillRepo.update(skill.id, { name });
        }}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        aria-label="Skill name"
        data-large
        className="mt-2 w-full bg-transparent text-xl font-semibold tracking-tight text-ink outline-none focus:text-accent-strong"
      />

      <FieldLabel>Stage</FieldLabel>
      <StagePicker value={skill.status} onChange={setStage} />

      {skill.status !== "target" && (
        <>
          <FieldLabel>Level</FieldLabel>
          <div role="radiogroup" aria-label="Level" className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                role="radio"
                aria-checked={n === skill.level}
                aria-label={`${n} of 5: ${LEVEL_WORD[n]}`}
                onClick={() => void skillRepo.update(skill.id, { level: n })}
                className={`h-9 flex-1 rounded-lg border transition-colors ${
                  n <= skill.level
                    ? "border-accent bg-accent"
                    : "border-edge-strong bg-surface hover:border-ink-faint"
                }`}
              />
            ))}
          </div>
          <p className="mt-2 text-sm font-medium text-accent">{LEVEL_WORD[skill.level]}</p>
        </>
      )}

      <FieldLabel>{NOTE_LABEL[skill.status]}</FieldLabel>
      <textarea
        value={note}
        rows={3}
        placeholder={NOTE_PLACEHOLDER[skill.status]}
        onChange={(e) => {
          const v = e.target.value;
          setNote(v);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => saveNote(v, skill), 700);
        }}
        onBlur={(e) => {
          window.clearTimeout(timer.current);
          saveNote(e.target.value, skill);
        }}
        className="w-full resize-y rounded-xl border border-edge bg-surface px-3.5 py-3 text-sm leading-relaxed text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-accent-dim"
      />

      {skill.status === "target" && (
        <button
          onClick={() => setStage("developing")}
          className="mt-5 w-full rounded-xl bg-accent py-3 text-[15px] font-semibold text-bg transition-colors hover:bg-accent-strong"
        >
          Start building it
        </button>
      )}
      {skill.status === "developing" && (
        <button
          onClick={() => setStage("have")}
          className="mt-5 w-full rounded-xl bg-accent py-3 text-[15px] font-semibold text-bg transition-colors hover:bg-accent-strong"
        >
          Got it: move to Current
        </button>
      )}

      <button
        onClick={() => {
          onDeleted();
          void skillRepo.removeWithUndo(skill.id);
        }}
        className="mt-3 w-full rounded-xl py-2.5 text-sm text-danger transition-colors hover:bg-danger/10"
      >
        Delete skill
      </button>
    </div>
  );
}

/** Add a skill: name first, then category and stage. */
function AddSkillForm({ onAdded, onCancel }: { onAdded: (id: number) => void; onCancel: () => void }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<SkillCategory>("engineering");
  const [status, setStatus] = useState<SkillStatus>("have");

  const add = async () => {
    const n = name.trim();
    if (!n) return;
    const id = await skillRepo.add({ name: n, category, status, level: DEFAULT_LEVEL[status] });
    onAdded(id);
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <button onClick={onCancel} className="text-sm text-ink-muted transition-colors hover:text-ink">
          Cancel
        </button>
        <p className="text-[15px] font-semibold">New skill</p>
        <button
          onClick={add}
          disabled={!name.trim()}
          className="text-sm font-semibold text-accent transition-opacity disabled:opacity-35"
        >
          Add
        </button>
      </div>

      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && add()}
        placeholder="e.g. Python, Customer service, CNC machining"
        aria-label="Skill name"
        className="mt-4 w-full rounded-xl border border-accent-dim bg-surface px-3.5 py-3 text-[15px] text-ink outline-none placeholder:text-ink-faint focus:border-accent"
      />

      <FieldLabel>Category</FieldLabel>
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            aria-pressed={category === c}
            className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
              category === c
                ? "border-accent bg-accent font-medium text-bg"
                : "border-edge bg-surface text-ink-muted hover:border-edge-strong hover:text-ink"
            }`}
          >
            {CATEGORY_SHORT[c]}
          </button>
        ))}
      </div>

      <FieldLabel>Stage</FieldLabel>
      <StagePicker value={status} onChange={setStatus} />

      <button
        onClick={add}
        disabled={!name.trim()}
        className="mt-6 w-full rounded-xl bg-accent py-3 text-[15px] font-semibold text-bg transition-[background-color,opacity] hover:bg-accent-strong disabled:opacity-35"
      >
        Add skill
      </button>
    </div>
  );
}

function EmptyState({
  onAdd,
  onLoad,
  exampleCount,
  ready,
}: {
  onAdd: () => void;
  onLoad: () => void;
  exampleCount: number;
  ready: boolean;
}) {
  return (
    <div className="mx-auto mt-14 max-w-sm text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-full bg-accent-dim text-accent">
        <svg viewBox="0 0 24 24" aria-hidden className="size-7 fill-none stroke-current" strokeWidth={1.75} strokeLinecap="round">
          <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
          <circle cx="15" cy="7" r="2" />
          <circle cx="9" cy="17" r="2" />
        </svg>
      </div>
      <p className="mt-4 text-lg font-semibold">Map your toolkit</p>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
        What you can do today, and the skills you&apos;re aiming for next.
      </p>
      <button
        onClick={onAdd}
        className="mt-5 w-full rounded-xl bg-accent py-3 text-[15px] font-semibold text-bg transition-colors hover:bg-accent-strong"
      >
        Add your first skill
      </button>
      {/* Held back until the track preference has loaded, so the count
          never briefly shows the unfiltered total. */}
      <button
        onClick={onLoad}
        disabled={!ready}
        className="mt-2 w-full rounded-xl py-2.5 text-sm text-accent transition-colors hover:bg-accent-dim disabled:opacity-50"
      >
        {ready ? `or load ${exampleCount} examples for your tracks` : "Loading examples…"}
      </button>
    </div>
  );
}
