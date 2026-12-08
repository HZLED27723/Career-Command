"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { applicationRepo, db, snapshotVaultDocument } from "@/lib/db";
import { downloadFile } from "@/lib/latex";
import { seasonInfo } from "@/lib/seasons";
import { issuerKey, monogramColour, shrinkLogo } from "@/lib/credentials";
import { logoSrc } from "@/lib/logoCache";
import { daysUntil, parseLocalDate } from "@/lib/actions";
import {
  DISCIPLINES,
  SUBMIT_STEP_ID,
  canWatchNextYear,
  intakeYear,
  nextIntakeOf,
  detectDisciplines,
  disciplineShort,
  disciplinesOf,
  defaultChecklist,
  fieldsOf,
  fitOf,
  initials,
  keyDates,
  moreFieldsOf,
  newStepId,
  parseListing,
  phaseOf,
  shortDay,
  showDate,
  stepDueIso,
  type Fit,
  type Phase,
  type PhaseInfo,
} from "@/lib/openings";
import type { Application, RoleTrack } from "@/lib/types";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ChipRow, PhoneTitle } from "@/components/ui/PhoneList";

/**
 * Watchlist (§7.48, polished in §7.49): a personal shelf of job postings —
 * including ones that don't open for months. The layout follows the job-board
 * split view (filter pills, list left, full listing right) in the app's own
 * tokens.
 *
 * A saved posting is a draft Application with `watching: true`, so it is the
 * same record the Tracker, Dashboard ("Applications open" / "Applications
 * close") and calendar export already read — there is no second list to keep
 * in step. Ticking the "Submit the application" step moves it to Applied.
 *
 * §7.49: cards lead with the countdown and a key-dates track (opens → apply
 * by → starts, with today marked); a remembered "Field" filter keeps to roles
 * the listing says hire from your field; a Timeline view lays every window
 * out across the coming months; steps show when they're due.
 *
 * The listing text is the user's own saved copy (listings get taken down);
 * the link goes back to the original. Nothing is fetched from the job board:
 * the user pastes what they're looking at, and the add form only pre-fills.
 */

/* ── small pieces ──────────────────────────────────────────────────────── */

const inputCls =
  "w-full rounded-lg border border-edge-strong bg-panel px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none";
const labelCls = "mb-1 flex items-baseline gap-2 font-mono text-[10px] tracking-widest text-ink-faint uppercase";

const Icon = ({ children, className = "size-4" }: { children: ReactNode; className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden
    className={`${className} shrink-0 fill-none stroke-current`}
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);
const PinIcon = () => (
  <Icon>
    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
    <circle cx="12" cy="10" r="2.3" />
  </Icon>
);
const ExternalIcon = () => (
  <Icon className="size-3.5">
    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </Icon>
);
const CheckIcon = () => (
  <Icon className="size-3.5">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Icon>
);
const TrashIcon = () => (
  <Icon className="size-4">
    <path d="M4.5 7h15M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2M6.5 7l1 12a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1l1-12" />
  </Icon>
);
const PencilIcon = () => (
  <Icon className="size-4">
    <path d="M4 20h4L19 9l-4-4L4 16z" />
    <path d="M13.5 6.5l4 4" />
  </Icon>
);
const FileIcon = () => (
  <Icon className="size-3.5">
    <path d="M14 3.5H7a1.5 1.5 0 0 0-1.5 1.5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8z" />
    <path d="M14 3.5V8h4.5M9 13h6M9 16.5h4" />
  </Icon>
);
const ClipIcon = () => (
  <Icon className="size-3.5">
    <path d="M16.5 7.5l-7.2 7.2a1.8 1.8 0 0 0 2.5 2.5l7.4-7.4a3.6 3.6 0 0 0-5.1-5.1L6.7 12a5.4 5.4 0 0 0 7.6 7.6l5.2-5.2" />
  </Icon>
);
const RepeatIcon = () => (
  <Icon className="size-5">
    <path d="M4 12V9a3 3 0 0 1 3-3h13l-3-3M20 12v3a3 3 0 0 1-3 3H4l3 3" />
  </Icon>
);
const CapIcon = () => (
  <Icon className="size-3.5">
    <path d="M2.5 9.5L12 5l9.5 4.5L12 14z" />
    <path d="M6.5 11.5v4c3.3 2.3 7.7 2.3 11 0v-4" />
  </Icon>
);

const progressOf = (a: Application) => {
  const list = a.checklist ?? [];
  return { done: list.filter((s) => s.done).length, total: list.length };
};

function useIsDesktop() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(min-width: 1024px)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => true,
  );
}

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/* ── the remembered "Field" (degree fit) ───────────────────────────────── */

/**
 * The field you're studying, for the fit filter. A per-device display
 * preference like the theme (localStorage, not synced): it decides what you
 * see, not what's stored. "" = any field.
 */
const FIELD_KEY = "cc-watch-field";
const fieldListeners = new Set<() => void>();
function readField(): string {
  try {
    return localStorage.getItem(FIELD_KEY) ?? "";
  } catch {
    return "";
  }
}
function writeField(v: string) {
  try {
    if (v) localStorage.setItem(FIELD_KEY, v);
    else localStorage.removeItem(FIELD_KEY);
  } catch {
    /* private mode: the filter still works this visit */
  }
  fieldListeners.forEach((l) => l());
}
function useField(): [string, (v: string) => void] {
  const v = useSyncExternalStore(
    (cb) => {
      fieldListeners.add(cb);
      window.addEventListener("storage", cb);
      return () => {
        fieldListeners.delete(cb);
        window.removeEventListener("storage", cb);
      };
    },
    readField,
    () => "",
  );
  return [v, writeField];
}

/** Fields worth offering even before any posting names them. */
const COMMON_FIELDS = ["Engineering", "Engineering & Mathematics", "IT & Computer Science", "Business & Management", "Sciences"];

function FitBadge({ app, field }: { app: Application; field: string }) {
  if (!field) return null;
  const fit: Fit = fitOf(app.hiringFrom, field);
  if (fit === "no") return null; // filtered out anyway; shown only when "Any field"
  const more = moreFieldsOf(app.hiringFrom);
  const text =
    fit === "yes"
      ? `Hires ${field}`
      : fit === "maybe"
        ? `Check the listing · ${more} more field${more === 1 ? "" : "s"} not shown`
        : "Field not listed";
  const tone =
    fit === "yes" ? "bg-ok/15 text-ok" : fit === "maybe" ? "bg-info/15 text-info" : "bg-raised text-ink-muted";
  return (
    <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs ${tone}`}>
      <CapIcon />
      {text}
    </span>
  );
}

/* ── the countdown and the key-dates track ─────────────────────────────── */

function countdown(
  p: PhaseInfo,
  app: Application,
  now: Date,
  /** The detail says it in full ("until applications open"); cards keep it short. */
  brief = false,
): { big: string; small: string; when?: string; tone: string } {
  const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const amount = (d: number) => (d <= 60 ? plural(d, "day") : d < 120 ? plural(Math.round(d / 7), "week") : plural(Math.round(d / 30.4), "month"));
  switch (p.phase) {
    case "soon":
      return {
        big: amount(p.days ?? 0),
        small: brief ? "until applications open" : "until it opens",
        when: `opens ${app.datesEstimated ? "≈ " : ""}${shortDay(app.opensDate, now)}`,
        tone: "text-ink",
      };
    case "open":
    case "closing":
      if (p.days === null) return { big: "Open now", small: "No closing date saved", tone: "text-ok" };
      return {
        big: p.days === 0 ? "Last day" : amount(p.days),
        small: p.days === 0 ? "Applications close today" : "left to apply",
        when: p.days === 0 ? undefined : `by ${app.datesEstimated ? "≈ " : ""}${shortDay(app.deadline, now)}`,
        tone: p.phase === "closing" ? "text-warn" : "text-ok",
      };
    case "closed":
      return { big: "Closed", small: `Applications closed ${shortDay(app.deadline, now)}`, tone: "text-ink-muted" };
    case "submitted":
      return {
        big: p.label,
        small: app.appliedDate ? `Applied ${shortDay(app.appliedDate, now)}` : "In your Tracker",
        tone: "text-info",
      };
    default:
      return { big: "No dates yet", small: "Add them to get reminders", tone: "text-ink-muted" };
  }
}

/**
 * Opens → Apply by → Starts on one line, evenly spaced, with today marked
 * where it falls between them. Passed points fill in.
 */
/** A track label: the year only when it changes from the point before (or from this year). */
const trackDay = (iso: string, prevIso: string | undefined, now: Date) => {
  const year = iso.slice(0, 4);
  const day = shortDay(iso, new Date(Number(year), 0, 1));
  return year === (prevIso?.slice(0, 4) ?? String(now.getFullYear())) ? day : `${day} ${year}`;
};

function DateTrack({ app, now, size = "card" }: { app: Application; now: Date; size?: "card" | "detail" }) {
  const big = size === "detail";
  const today = todayIso();
  const pts: { key: string; label: string; iso: string; isToday?: boolean }[] = keyDates(app);
  if (pts.length === 0) return null;
  // In the detail, a posting that hasn't opened starts its line at today,
  // so the wait before "Opens" reads as part of the timeline.
  if (big && today < pts[0].iso) pts.unshift({ key: "today", label: "Today", iso: today, isToday: true });
  const n = pts.length;
  const at = (i: number) => (n === 1 ? 50 : (i / (n - 1)) * 100);

  // Where today sits along the track, 0–100.
  let todayPos: number;
  if (today <= pts[0].iso) todayPos = n === 1 ? 50 : 0;
  else if (today >= pts[n - 1].iso) todayPos = n === 1 ? 50 : 100;
  else {
    const i = pts.findIndex((p, k) => k < n - 1 && today >= p.iso && today < pts[k + 1].iso);
    const a = parseLocalDate(pts[i].iso)!.getTime();
    const b = parseLocalDate(pts[i + 1].iso)!.getTime();
    const t = parseLocalDate(today)!.getTime();
    todayPos = at(i) + ((t - a) / (b - a)) * (at(i + 1) - at(i));
  }
  const before = today < pts[0].iso;

  return (
    <div className={big ? "px-2" : "px-1.5"}>
      <div className={`relative ${big ? "h-5" : "h-4"}`}>
        {/* the line, filled up to today */}
        <div className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-edge-strong" />
        <div
          className="absolute top-1/2 left-0 h-0.5 -translate-y-1/2 rounded-full bg-accent/70"
          style={{ width: `${n === 1 ? 0 : todayPos}%` }}
        />
        {pts.map((p, i) => {
          const passed = p.iso <= today;
          return (
            <span
              key={p.key}
              title={`${p.label} ${showDate(p.iso)}`}
              className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${
                big ? "size-3.5" : "size-3"
              } ${p.isToday ? "border-ink bg-ink" : passed ? "border-accent bg-accent" : "border-edge-strong bg-surface"}`}
              style={{ left: `${at(i)}%` }}
            />
          );
        })}
        {/* today */}
        {!(before && n > 1 && todayPos === 0) && !pts[0].isToday && (
          <span
            aria-hidden
            className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${todayPos}%` }}
          >
            <span className={`block rounded-full bg-ink ring-2 ring-surface ${big ? "size-2" : "size-1.5"}`} />
          </span>
        )}
      </div>
      <div className={`relative ${big ? "mt-2 h-9" : "mt-1.5 h-8"}`}>
        {pts.map((p, i) => (
          <span
            key={p.key}
            className={`absolute top-0 whitespace-nowrap ${i === 0 && n > 1 ? "" : i === n - 1 && n > 1 ? "-translate-x-full" : "-translate-x-1/2"}`}
            style={{ left: `${at(i)}%` }}
          >
            <span className={`block font-mono tracking-widest text-ink-faint uppercase ${big ? "text-[10px]" : "text-[9px]"} ${i === n - 1 && n > 1 ? "text-right" : i === 0 && n > 1 ? "" : "text-center"}`}>
              {p.label}
            </span>
            <span className={`block text-ink ${big ? "text-sm" : "text-xs"} ${i === n - 1 && n > 1 ? "text-right" : i === 0 && n > 1 ? "" : "text-center"}`}>
              {trackDay(p.iso, pts[i - 1]?.iso, now)}
            </span>
          </span>
        ))}
      </div>
      <span className="sr-only">
        {pts.map((p) => `${p.label} ${showDate(p.iso)}`).join(", ")}. Today is {showDate(today)}.
      </span>
    </div>
  );
}

/* ── filters ───────────────────────────────────────────────────────────── */

type StatusFilter = "all" | "soon" | "open" | "closing" | "submitted" | "closed";
type SortKey = "next" | "opens" | "closes" | "added";
type View = "list" | "timeline";

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "soon", label: "Not open yet" },
  { value: "open", label: "Open now" },
  { value: "closing", label: "Closing soon" },
  { value: "submitted", label: "Applied" },
  { value: "closed", label: "Closed" },
];

const matchesStatus = (a: Application, f: StatusFilter, now: Date) => {
  const p = phaseOf(a, now).phase;
  if (f === "all") return true;
  if (f === "open") return p === "open" || p === "closing";
  return p === f;
};

/** The date that matters most right now: opening if not yet open, else closing. */
const nextDate = (a: Application, now: Date) => {
  const p = phaseOf(a, now).phase;
  return (p === "soon" ? a.opensDate : a.deadline) ?? "9999";
};

/** A filter shaped like a pill, like the job board's — a native select underneath. */
function PillSelect({
  label,
  value,
  onChange,
  options,
  icon,
  grow = false,
}: {
  grow?: boolean;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  icon?: ReactNode;
}) {
  const active = value !== options[0]?.value;
  return (
    <label
      className={`relative inline-flex min-h-10 items-center rounded-full border text-sm transition-colors focus-within:border-accent ${grow ? "min-w-0 flex-1" : ""} ${
        active ? "border-accent bg-accent-dim text-accent-strong" : "border-edge-strong text-ink-muted hover:text-ink"
      }`}
    >
      {icon && <span className="pointer-events-none absolute left-3.5">{icon}</span>}
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`cursor-pointer appearance-none truncate rounded-full bg-transparent py-2 pr-8 focus:outline-none ${icon ? "pl-9" : "pl-4"} ${grow ? "w-full min-w-0" : ""}`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value} className="bg-panel text-ink">
            {o.value === options[0].value ? `${label}: ${o.label}` : o.label}
          </option>
        ))}
      </select>
      <svg viewBox="0 0 24 24" aria-hidden className="pointer-events-none absolute right-3 size-4 fill-none stroke-current" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d="M6 9l6 6 6-6" />
      </svg>
    </label>
  );
}

function ViewSwitch({ view, onChange, className = "" }: { view: View; onChange: (v: View) => void; className?: string }) {
  return (
    <div role="radiogroup" aria-label="View" className={`inline-flex rounded-full border border-edge-strong p-0.5 ${className}`}>
      {(["list", "timeline"] as View[]).map((v) => (
        <button
          key={v}
          role="radio"
          aria-checked={view === v}
          onClick={() => onChange(v)}
          className={`flex-1 rounded-full px-3.5 py-1.5 text-sm capitalize transition-colors ${
            view === v ? "bg-raised font-medium text-ink" : "text-ink-muted hover:text-ink"
          }`}
        >
          {v}
        </button>
      ))}
    </div>
  );
}

/* ── list card ─────────────────────────────────────────────────────────── */

/**
 * Company logos by company (§7.50): a row's own upload, else one another
 * row of the same company has. Filled by the page; the example card has none.
 */
const LogoContext = createContext<Map<string, Blob>>(new Map());
const useLogo = (company: string, own?: Blob) => {
  const shared = useContext(LogoContext);
  return own ?? shared.get(issuerKey(company));
};

function CompanyTile({ company, logo, size = "size-10" }: { company: string; logo?: Blob; size?: string }) {
  const blob = useLogo(company, logo);
  const url = logoSrc(company, blob);
  return (
    <span
      aria-hidden
      className={`relative grid ${size} shrink-0 place-items-center overflow-hidden rounded-lg font-mono text-xs font-semibold text-mist ${
        url ? "ring-1 ring-edge-strong" : ""
      }`}
      style={url ? undefined : { backgroundColor: monogramColour(company) }}
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- a local Blob URL
        <img src={url} alt="" decoding="sync" className="absolute inset-0 size-full bg-paper object-contain p-0.5" />
      ) : (
        initials(company)
      )}
    </span>
  );
}

/** Read an image file or pasted image into a small logo, or say why not. */
async function toLogo(file: File | Blob | undefined): Promise<Blob | string> {
  if (!file) return "No image found.";
  if (!file.type.startsWith("image/")) return "That isn't an image. Use a PNG, JPG, SVG or WebP.";
  try {
    return await shrinkLogo(file);
  } catch (e) {
    return e instanceof Error ? e.message : "That image couldn't be read.";
  }
}

function OpeningCard({
  app,
  now,
  field,
  selected,
  onSelect,
  example = false,
}: {
  app: Application;
  now: Date;
  field: string;
  selected: boolean;
  onSelect?: () => void;
  example?: boolean;
}) {
  const { done, total } = progressOf(app);
  const p = phaseOf(app, now);
  const c = countdown(p, app, now);
  const meta = [app.locations, app.pay].filter(Boolean).join(" · ");
  const discs = disciplinesOf(app);
  const Tag = example ? "div" : "button";
  return (
    <Tag
      {...(example ? {} : { onClick: onSelect, "aria-pressed": selected })}
      className={`block w-full rounded-xl border bg-surface p-4 text-left transition-colors ${
        selected ? "border-accent bg-panel" : "border-edge hover:border-edge-strong"
      } ${p.phase === "closed" || p.phase === "submitted" ? "opacity-80" : ""}`}
    >
      <span className="flex items-center gap-3">
        <CompanyTile company={app.company} logo={app.companyLogo} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm text-ink-muted">{app.company || "Company not set"}</span>
          <span className="mt-0.5 block text-[15px] leading-snug font-semibold text-ink [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] overflow-hidden">
            {app.role || "Untitled role"}
          </span>
        </span>
        {total > 0 && (
          <span
            className={`shrink-0 self-start rounded-full px-2 py-0.5 font-mono text-[11px] ${
              done === total ? "bg-accent-dim text-accent-strong" : "bg-raised text-ink-muted"
            }`}
            title={`${done} of ${total} steps done`}
          >
            {done}/{total}
          </span>
        )}
      </span>

      {/* The decision driver: how long, and the dates on one line. */}
      <span className="mt-3.5 block rounded-lg bg-panel px-3 pt-2.5 pb-1">
        <span className="flex items-baseline gap-2">
          <span className={`text-xl leading-none font-semibold tracking-tight tabular-nums ${c.tone}`}>{c.big}</span>
          <span className="min-w-0 truncate text-xs text-ink-muted">{c.small}</span>
          {c.when && <span className="ml-auto shrink-0 text-xs font-medium text-ink">{c.when}</span>}
        </span>
        <span className="mt-3 block">
          <DateTrack app={app} now={now} />
        </span>
      </span>

      {/* Where, and who it's for — indented to line up with the number above. */}
      {(meta || discs.length > 0) && (
        <span className="mt-3 flex items-center gap-3 px-3 text-sm text-ink-muted">
          {meta && (
            <span className="flex min-w-0 flex-1 items-center gap-1.5">
              <PinIcon />
              <span className="min-w-0 truncate">{meta}</span>
            </span>
          )}
          {discs.length > 0 && (
            <span className="ml-auto flex shrink-0 items-center gap-1" title={discs.join(", ")}>
              {discs.slice(0, 2).map((d) => (
                <span key={d} className="rounded-full bg-raised px-2 py-0.5 text-xs whitespace-nowrap text-ink">
                  {disciplineShort(d)}
                </span>
              ))}
              {discs.length > 2 && <span className="text-xs text-ink-faint">+{discs.length - 2}</span>}
            </span>
          )}
        </span>
      )}
      {field && fitOf(app.hiringFrom, field) !== "no" && (
        <span className="mt-2.5 block px-3">
          <FitBadge app={app} field={field} />
        </span>
      )}
    </Tag>
  );
}

/* ── timeline view ─────────────────────────────────────────────────────── */

const MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const BAR_TONE: Record<Phase, string> = {
  soon: "border border-accent/60 bg-accent-dim",
  open: "bg-ok/70",
  closing: "bg-warn/80",
  closed: "bg-edge-strong",
  submitted: "bg-info/60",
  undated: "bg-edge-strong",
};

/**
 * Every opening's application window (opens → apply by) across the coming
 * months, with today marked. The view for "what opens when".
 */
function Timeline({
  rows,
  now,
  selectedId,
  onSelect,
}: {
  rows: Application[];
  now: Date;
  selectedId?: number;
  onSelect: (id: number) => void;
}) {
  const dated = rows.filter((a) => a.opensDate || a.deadline);
  const undated = rows.length - dated.length;
  // From last month (so a window that just opened still shows its start) to
  // the last date saved: whole months, at least five, at most thirteen.
  const first = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastIso = dated
    .flatMap((a) => [a.opensDate, a.deadline])
    .filter(Boolean)
    .sort()
    .at(-1);
  const lastDate = parseLocalDate(lastIso) ?? now;
  const span = Math.min(
    13,
    Math.max(5, (lastDate.getFullYear() - first.getFullYear()) * 12 + lastDate.getMonth() - first.getMonth() + 1),
  );
  const end = new Date(first.getFullYear(), first.getMonth() + span, 1);
  const total = end.getTime() - first.getTime();
  const x = (d: Date) => Math.min(100, Math.max(0, ((d.getTime() - first.getTime()) / total) * 100));
  const months = Array.from({ length: span }, (_, i) => new Date(first.getFullYear(), first.getMonth() + i, 1));
  const todayX = x(now);
  const shown = new Set(dated.map((a) => phaseOf(a, now).phase));

  if (dated.length === 0)
    return (
      <p className="rounded-xl border border-edge bg-surface p-5 text-sm text-ink-muted">
        None of these openings has a date yet. Add when applications open or close to see them here.
      </p>
    );

  /** The label column and the gap after it; the track takes the rest. */
  const LABEL = "w-[10.75rem] shrink-0 sm:w-[12.75rem]"; // includes the row padding it pulls in (-ml-3 pl-3)
  const trackOverlay = "pointer-events-none absolute inset-y-0 right-3 left-[calc(10rem+1.5rem)] sm:left-[calc(12rem+1.5rem)]";

  return (
    <div className="overflow-x-auto rounded-xl border border-edge bg-surface">
      <div className="relative min-w-[600px] pb-3">
        {/* month grid and today, behind every row */}
        <div aria-hidden className={trackOverlay}>
          {months.map((m, i) => (
            <span key={i} className="absolute inset-y-0 border-l border-edge/70" style={{ left: `${x(m)}%` }} />
          ))}
          <span className="absolute top-0 bottom-0 w-px bg-ink/70" style={{ left: `${todayX}%` }}>
            <span className="absolute -top-0.5 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-ink" />
          </span>
        </div>

        {/* month header */}
        <div className="flex gap-3 px-3">
          <span className={`${LABEL} sticky left-0 z-20 -ml-3 bg-surface pt-3 pl-3 font-mono text-[10px] tracking-widest text-ink-faint uppercase`}>
            {dated.length} opening{dated.length === 1 ? "" : "s"}
          </span>
          <div className="relative mt-3 h-5 flex-1">
            {months.map((m, i) => (
              <span
                key={i}
                className="absolute top-0 pl-1.5 font-mono text-[10px] tracking-widest whitespace-nowrap text-ink-faint uppercase"
                style={{ left: `${x(m)}%` }}
              >
                {MONTH_SHORT[m.getMonth()]}
                {m.getMonth() === 0 || i === 0 ? ` ${String(m.getFullYear()).slice(2)}` : ""}
              </span>
            ))}
          </div>
        </div>

        <ul className="mt-1">
          {dated.map((a) => {
            const p = phaseOf(a, now);
            const o = parseLocalDate(a.opensDate);
            const c = parseLocalDate(a.deadline);
            const from = o ? x(o) : c ? x(c) : 0;
            const to = c ? x(c) : o ? x(o) : 0;
            const point = !o || !c;
            const sel = selectedId === a.id;
            return (
              <li key={a.id}>
                <button
                  onClick={() => onSelect(a.id)}
                  aria-pressed={sel}
                  className={`group flex w-full items-center gap-3 px-3 py-2 text-left transition-colors ${
                    sel ? "bg-raised" : "hover:bg-panel"
                  }`}
                >
                  <span
                    className={`${LABEL} sticky left-0 z-20 -my-2 -ml-3 flex min-w-0 items-center gap-2 py-2 pl-3 transition-colors ${
                      sel ? "bg-raised" : "bg-surface group-hover:bg-panel"
                    }`}
                  >
                    <CompanyTile company={a.company} logo={a.companyLogo} size="size-7" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm text-ink">{a.company || "Company not set"}</span>
                      <span className="block truncate text-xs text-ink-muted">{a.role}</span>
                    </span>
                  </span>
                  <span className="relative h-7 flex-1">
                    <span
                      title={`${p.label}${o ? ` · opens ${showDate(a.opensDate)}` : ""}${c ? ` · closes ${showDate(a.deadline)}` : ""}`}
                      className={`absolute top-1/2 h-3.5 -translate-y-1/2 rounded-full ${BAR_TONE[p.phase]} ${sel ? "ring-2 ring-accent/60" : ""}`}
                      style={
                        point
                          ? { left: `calc(${from}% - 7px)`, width: 14 }
                          : { left: `${from}%`, width: `max(14px, ${to - from}%)` }
                      }
                    />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 px-3 text-[11px] text-ink-muted">
          {(
            [
              ["soon", "Not open yet"],
              ["open", "Open"],
              ["closing", "Closing soon"],
              ["submitted", "Applied"],
              ["closed", "Closed"],
            ] as [Phase, string][]
          )
            .filter(([ph]) => shown.has(ph))
            .map(([ph, label]) => (
              <span key={ph} className="flex items-center gap-1.5">
                <span className={`h-2.5 w-5 rounded-full ${BAR_TONE[ph]}`} /> {label}
              </span>
            ))}
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-px bg-ink/70" /> Today
          </span>
          {undated > 0 && <span className="text-ink-faint">{undated} without dates not shown</span>}
        </div>
      </div>
    </div>
  );
}

/* ── this week (§7.52) ─────────────────────────────────────────────────── */

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "Today", "Tomorrow", or "Mon 14 Dec". */
function dayWord(iso: string, now: Date) {
  const d = parseLocalDate(iso);
  if (!d) return "";
  const n = daysUntil(d, now);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  return `${WEEKDAY[d.getDay()]} ${d.getDate()} ${MONTH_SHORT[d.getMonth()]}`;
}

interface WeekItem {
  app: Application;
  kind: "opens" | "closes";
  iso: string;
  days: number;
  line: string;
}

/**
 * What opens and what closes in the next seven days, across every watched
 * posting regardless of the filters below — the week at a glance. A posting
 * closing soon shows the next step still to do, not every step due that day.
 */
function ThisWeek({ apps, now, onSelect }: { apps: Application[]; now: Date; onSelect: (id: number) => void }) {
  const items: WeekItem[] = [];
  let next: { app: Application; text: string; days: number } | undefined;
  for (const a of apps) {
    if (a.status !== "draft") continue;
    const p = phaseOf(a, now);
    const steps = a.checklist ?? [];
    if (p.phase === "soon" && p.days !== null) {
      const remind = steps.find((s) => s.id === "remind");
      if (p.days <= 7)
        items.push({
          app: a,
          kind: "opens",
          iso: a.opensDate!,
          days: p.days,
          line: remind && !remind.done ? "Pre-register or set a reminder" : "Ready when it opens",
        });
      else if (!next || p.days < next.days) next = { app: a, text: `opens ${shortDay(a.opensDate, now)}`, days: p.days };
    } else if ((p.phase === "open" || p.phase === "closing") && p.days !== null) {
      const todo = steps.filter((s) => !s.done);
      if (p.days <= 7)
        items.push({
          app: a,
          kind: "closes",
          iso: a.deadline!,
          days: p.days,
          line: todo.length ? `Next: ${todo[0].text}` : "All steps done",
        });
      else if (!next || p.days < next.days) next = { app: a, text: `closes ${shortDay(a.deadline, now)}`, days: p.days };
    }
  }
  items.sort((x, y) => x.iso.localeCompare(y.iso));

  if (items.length === 0)
    return (
      <p className="flex flex-wrap items-center gap-x-2 rounded-xl border border-edge bg-surface px-4 py-3 text-sm text-ink-muted">
        <span className="font-mono text-[10px] tracking-widest text-ink-faint uppercase">This week</span>
        <span>Nothing opens or closes in the next 7 days.</span>
        {next && (
          <button onClick={() => onSelect(next.app.id)} className="text-accent hover:text-accent-strong">
            Next: {next.app.company} {next.text}
          </button>
        )}
      </p>
    );

  return (
    <section aria-labelledby="week-h">
      <div className="mb-2 flex items-baseline gap-2">
        <h3 id="week-h" className="font-mono text-[10px] tracking-widest text-ink-faint uppercase">
          This week
        </h3>
        <span className="text-xs text-ink-faint">next 7 days</span>
      </div>
      <ul className="flex snap-x gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none] md:grid md:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] md:overflow-visible">
        {items.map((it) => {
          const tone =
            it.kind === "opens" ? "text-info" : it.days <= 1 ? "text-danger" : "text-warn";
          return (
            <li key={`${it.app.id}-${it.kind}`} className="w-[78%] max-w-72 shrink-0 snap-start md:w-auto md:max-w-none">
              <button
                onClick={() => onSelect(it.app.id)}
                className="flex h-full w-full items-start gap-3 rounded-xl border border-edge bg-surface p-3 text-left transition-colors hover:border-edge-strong"
              >
                <CompanyTile company={it.app.company} logo={it.app.companyLogo} size="size-8" />
                <span className="min-w-0 flex-1">
                  <span className={`block font-mono text-[11px] ${tone}`}>
                    {dayWord(it.iso, now)} · {it.kind === "opens" ? "opens" : "closes"}
                    {it.app.datesEstimated ? " (est.)" : ""}
                  </span>
                  <span className="mt-0.5 block truncate text-sm font-medium text-ink">{it.app.company || it.app.role}</span>
                  <span className="block truncate text-xs text-ink-muted">{it.line}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ── detail ────────────────────────────────────────────────────────────── */

function Fact({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div>
      <dt className="font-mono text-[10px] tracking-widest text-ink-faint uppercase">{label}</dt>
      <dd className="mt-0.5 text-[15px] text-ink">{value}</dd>
    </div>
  );
}

/**
 * Which document went with this application (§7.52). The CV step and the
 * cover letter step attach a copy of a Vault document — the same
 * `submittedResume` / `submittedCover` the Tracker shows, so it's recorded
 * once. A copy, not a link: editing the Vault later doesn't rewrite what
 * was sent.
 */
function StepDocs({ app, stepId }: { app: Application; stepId: string }) {
  const field = stepId === "cv" ? "submittedResume" : stepId === "cover" ? "submittedCover" : null;
  const vault = useLiveQuery(async () => ({
    resume: !!(await db.resumeVersions.where("engine").equals("visual").last()),
    cv: !!(await db.resumeVersions.where("engine").equals("cv").last()),
    cover: !!(await db.coverLetters.toCollection().last()),
  }), []);
  const [busy, setBusy] = useState(false);
  if (!field) return null;
  const doc = app[field];

  const attach = async (kind: "resume" | "cv" | "cover") => {
    setBusy(true);
    try {
      const snap = await snapshotVaultDocument(kind);
      if (snap) await applicationRepo.update(app.id, { [field]: snap });
    } finally {
      setBusy(false);
    }
  };

  const chipBtn =
    "rounded-full border border-edge-strong px-2.5 py-0.5 text-xs text-ink-muted transition-colors hover:border-accent hover:text-ink disabled:opacity-50 max-md:py-1.5";
  const options: { kind: "resume" | "cv" | "cover"; label: string; has?: boolean }[] =
    field === "submittedResume"
      ? [
          { kind: "resume", label: "Resume", has: vault?.resume },
          { kind: "cv", label: "Technical CV", has: vault?.cv },
        ]
      : [{ kind: "cover", label: "Cover letter", has: vault?.cover }];
  const available = options.filter((o) => o.has);

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 pr-3 pb-2.5 pl-11 text-xs">
      {doc ? (
        <>
          <span className="inline-flex max-w-full min-w-0 items-center gap-1.5 rounded-full bg-raised px-2.5 py-1 text-ink">
            <FileIcon />
            <span className="truncate" title={doc.name}>{doc.name}</span>
          </span>
          <span className="text-ink-faint">attached {shortDay(doc.attachedAt.slice(0, 10))}</span>
          {doc.file && (
            <button
              data-inline
              onClick={() => downloadFile(doc.file as Blob, doc.fileName ?? doc.name)}
              className="text-accent hover:text-accent-strong"
            >
              Download
            </button>
          )}
          <button
            data-inline
            onClick={() => void applicationRepo.update(app.id, { [field]: undefined })}
            className="text-ink-faint transition-colors hover:text-danger"
          >
            Remove
          </button>
        </>
      ) : vault === undefined ? null : available.length > 0 ? (
        <>
          <span className="inline-flex items-center gap-1 text-ink-faint">
            <ClipIcon />
            Attach from Vault:
          </span>
          {available.map((o) => (
            <button key={o.kind} data-inline disabled={busy} onClick={() => void attach(o.kind)} className={chipBtn}>
              {o.label}
            </button>
          ))}
        </>
      ) : (
        <Link href="/workspace" className="inline-flex items-center gap-1 text-ink-faint hover:text-accent">
          <ClipIcon />
          Put your {field === "submittedResume" ? "resume" : "cover letter"} in the Vault to attach it here →
        </Link>
      )}
    </div>
  );
}

function Checklist({ app, now }: { app: Application; now: Date }) {
  const [text, setText] = useState("");
  const list = app.checklist ?? [];
  const done = list.filter((s) => s.done).length;

  const toggle = async (id: string) => {
    const next = list.map((s) => (s.id === id ? { ...s, done: !s.done } : s));
    const nowDone = next.find((s) => s.id === id)?.done;
    await applicationRepo.update(app.id, { checklist: next });
    // The one step with a consequence: submitting is what moves the record
    // through the Tracker. Un-ticking never rewinds it — the Tracker owns
    // status, and its history is append-only.
    if (id === SUBMIT_STEP_ID && nowDone && app.status === "draft") {
      await applicationRepo.setStatus(app.id, "applied");
      await applicationRepo.update(app.id, { appliedDate: app.appliedDate ?? todayIso() });
    }
  };
  const add = async () => {
    const t = text.trim();
    if (!t) return;
    setText("");
    await applicationRepo.update(app.id, { checklist: [...list, { id: newStepId(), text: t, done: false }] });
  };
  const remove = (id: string) =>
    applicationRepo.update(app.id, { checklist: list.filter((s) => s.id !== id) });

  /** "by 1 Mar" · amber within a week · red once past (only while not done). */
  const dueHint = (stepId: string, isDone: boolean) => {
    const iso = stepDueIso(stepId, app);
    const due = parseLocalDate(iso);
    if (!due || isDone) return null;
    const d = daysUntil(due, now);
    const tone = d < 0 ? "text-danger" : d <= 7 ? "text-warn" : "text-ink-faint";
    const text = d < 0 ? `was due ${shortDay(iso, now)}` : d === 0 ? "due today" : `by ${shortDay(iso, now)}`;
    return <span className={`shrink-0 font-mono text-[11px] ${tone}`}>{text}</span>;
  };

  return (
    <section aria-labelledby="steps-h" className="mt-8">
      <div className="flex items-baseline justify-between">
        <h3 id="steps-h" className="text-lg font-semibold">Your steps</h3>
        <span className="font-mono text-xs text-ink-muted">
          {done} of {list.length} done
        </span>
      </div>
      <div
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-raised"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={list.length}
        aria-valuenow={done}
        aria-label="Steps done"
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-300"
          style={{ width: list.length ? `${(done / list.length) * 100}%` : 0 }}
        />
      </div>

      <ul className="mt-3 divide-y divide-edge rounded-xl border border-edge bg-surface">
        {list.map((s) => (
          <li key={s.id} className="group">
            <div className="flex items-center gap-1 pr-1">
            <button
              role="checkbox"
              aria-checked={s.done}
              onClick={() => void toggle(s.id)}
              className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left"
            >
              <span
                aria-hidden
                className={`grid size-5 shrink-0 place-items-center rounded-md border transition-[background-color,border-color,scale] duration-150 ${
                  s.done ? "scale-100 border-accent bg-accent text-bg" : "border-edge-strong"
                }`}
              >
                {s.done && <CheckIcon />}
              </span>
              <span className={`min-w-0 flex-1 text-[15px] ${s.done ? "text-ink-faint line-through" : "text-ink"}`}>
                {s.text}
              </span>
              {dueHint(s.id, s.done)}
            </button>
            <button
              onClick={() => void remove(s.id)}
              aria-label={`Remove step: ${s.text}`}
              className="rounded-sm px-2 text-ink-faint transition-colors hover:text-danger md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
            >
              ×
            </button>
            </div>
            <StepDocs app={app} stepId={s.id} />
          </li>
        ))}
      </ul>

      <form
        className="mt-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void add();
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Add a step: online test, referee form…"
          className={inputCls}
          aria-label="New step"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="shrink-0 rounded-lg bg-accent-dim px-4 text-sm font-medium text-accent-strong transition-colors hover:bg-accent hover:text-bg disabled:opacity-40"
        >
          Add
        </button>
      </form>
      {app.status === "draft" && (
        <p className="mt-2 text-xs text-ink-faint">
          Ticking “Submit the application” moves this to Applied in the Tracker.
        </p>
      )}
    </section>
  );
}

function NotesBox({ app }: { app: Application }) {
  const [value, setValue] = useState(app.notes ?? "");
  return (
    <section className="mt-8">
      <h3 className="text-lg font-semibold">Notes</h3>
      <textarea
        value={value}
        onChange={(e) => setValue(e.target.value)}
        // Saves when you leave the box; the parent re-keys per application, so
        // switching away flushes through blur as well.
        onBlur={() => value !== (app.notes ?? "") && void applicationRepo.update(app.id, { notes: value })}
        rows={3}
        placeholder="Who to contact, what to mention, anything you want to remember…"
        className={`${inputCls} mt-2 resize-y`}
      />
    </section>
  );
}

function Description({ app }: { app: Application }) {
  const [expanded, setExpanded] = useState(false);
  const text = app.jobDescription?.trim();
  if (!text)
    return (
      <section className="mt-8">
        <h3 className="text-lg font-semibold">Listing</h3>
        <p className="mt-2 text-sm text-ink-muted">
          No description saved. Edit this opening and paste the listing text, so you still have it when the page is taken down.
        </p>
      </section>
    );
  const long = text.length > 900;
  return (
    <section className="mt-8">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-lg font-semibold">Listing</h3>
        {app.jobCapturedAt && (
          <span className="font-mono text-[11px] text-ink-faint">
            Saved {showDate(app.jobCapturedAt.slice(0, 10))}
          </span>
        )}
      </div>
      <div
        className={`relative mt-2 text-[15px] leading-relaxed whitespace-pre-wrap text-ink-muted ${
          long && !expanded ? "max-h-64 overflow-hidden" : ""
        }`}
      >
        {text}
        {long && !expanded && (
          <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-surface to-transparent" />
        )}
      </div>
      {long && (
        <button onClick={() => setExpanded((v) => !v)} className="mt-2 text-sm text-accent hover:text-accent-strong">
          {expanded ? "Show less" : "Show the whole listing"}
        </button>
      )}
    </section>
  );
}

/** No link saved yet: a box to paste one, right where the button would be. */
function AddLink({ app }: { app: Application }) {
  const [url, setUrl] = useState("");
  const ok = /^https?:\/\/\S+$/i.test(url.trim());
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ok)
          void applicationRepo.update(app.id, {
            jobUrl: url.trim(),
            source: app.source ?? (/prosple/i.test(url) ? "Prosple" : undefined),
          });
      }}
      className="flex w-full min-w-0 basis-full gap-2"
    >
      <input
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        type="url"
        placeholder="Paste the listing link"
        aria-label="Listing link"
        className={inputCls}
      />
      <button
        type="submit"
        disabled={!ok}
        className="shrink-0 rounded-lg bg-accent-dim px-4 text-sm font-medium text-accent-strong transition-colors hover:bg-accent hover:text-bg disabled:opacity-40"
      >
        Save link
      </button>
    </form>
  );
}

/**
 * The detail's company tile doubles as the way to add a logo: tap it, pick
 * an image. A small + shows while there's none.
 */
function DetailLogo({ app }: { app: Application }) {
  const has = !!useLogo(app.company, app.companyLogo);
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="relative shrink-0">
      <label
        className="relative block cursor-pointer rounded-lg focus-within:ring-2 focus-within:ring-accent"
        title={has ? "Change the company logo" : "Add the company logo"}
      >
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label={has ? "Change the company logo" : "Add the company logo"}
          onChange={async (e) => {
            const out = await toLogo(e.target.files?.[0]);
            e.target.value = "";
            if (typeof out === "string") return setError(out);
            setError(null);
            await applicationRepo.update(app.id, { companyLogo: out });
          }}
        />
        <CompanyTile company={app.company} logo={app.companyLogo} size="size-14" />
        {!has && (
          <span
            aria-hidden
            className="absolute -right-1.5 -bottom-1.5 grid size-5 place-items-center rounded-full border-2 border-surface bg-accent text-[13px] leading-none font-bold text-bg"
          >
            +
          </span>
        )}
      </label>
      {error && (
        <span role="alert" className="absolute top-full left-0 mt-2 w-56 text-xs text-danger">
          {error}
        </span>
      )}
    </span>
  );
}

function OpeningDetail({
  app,
  now,
  field,
  follower,
  onOpen,
  onEdit,
  onRemoved,
}: {
  app: Application;
  now: Date;
  field: string;
  /** Next year's intake of this posting, if you're already watching it. */
  follower?: Application;
  onOpen: (id: number) => void;
  onEdit: () => void;
  onRemoved: () => void;
}) {
  const p = phaseOf(app, now);
  const c = countdown(p, app, now, true);
  const nextYear = intakeYear(app);
  const watchNext = async () => onOpen(await applicationRepo.add(nextIntakeOf(app)));
  const safeUrl = app.jobUrl && /^https?:\/\//i.test(app.jobUrl) ? app.jobUrl : undefined;
  const meta = [app.locations, app.pay].filter(Boolean).join(" · ");
  const discs = disciplinesOf(app);
  const hasDates = keyDates(app).length > 0;
  return (
    <article className="animate-fade-in">
      {/* Who and what: the logo beside company, role and where — one block. */}
      <header className="flex items-start gap-4">
        <DetailLogo app={app} />
        <div className="min-w-0 flex-1">
          <p className="text-sm text-ink-muted">{app.company || "Company not set"}</p>
          <h2 data-watch-title className="mt-0.5 text-[22px] leading-tight font-bold tracking-[-0.015em] text-balance lg:text-[26px]">
            {app.role || "Untitled role"}
          </h2>
          {meta && (
            <p className="mt-1.5 flex items-start gap-1.5 text-sm text-ink-muted">
              <span className="mt-0.5"><PinIcon /></span>
              <span className="min-w-0">{meta}</span>
            </p>
          )}
          {(app.jobType || discs.length > 0 || (field && fitOf(app.hiringFrom, field) !== "no")) && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {app.jobType && (
                <span className="rounded-full border border-edge-strong px-2.5 py-1 text-xs text-ink-muted">{app.jobType}</span>
              )}
              {discs.map((d) => (
                <span key={d} className="rounded-full bg-raised px-2.5 py-1 text-xs text-ink">{d}</span>
              ))}
              <FitBadge app={app} field={field} />
            </div>
          )}
        </div>
      </header>

      {/* When: the countdown with the one thing to do about it, then the dates. */}
      <div className="mt-5 rounded-xl border border-edge bg-panel p-4 sm:p-5">
        {app.datesEstimated && (
          <div className="-mx-1 mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg bg-info/10 px-3 py-2.5 text-sm text-info">
            <span className="min-w-0 flex-1 basis-56">
              Dates estimated from last year&apos;s intake. Check them when the new listing is out.
            </span>
            <span className="flex gap-3">
              <button
                data-inline
                onClick={() => void applicationRepo.update(app.id, { datesEstimated: undefined })}
                className="font-medium hover:underline"
              >
                Dates are right
              </button>
              <button data-inline onClick={onEdit} className="hover:underline">
                Edit dates
              </button>
            </span>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="min-w-0">
            <p className={`text-[28px] leading-none font-semibold tracking-tight tabular-nums ${c.tone}`}>{c.big}</p>
            <p className="mt-1.5 text-sm text-ink-muted">{c.small}</p>
          </div>
          {safeUrl && (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-bg transition-colors hover:bg-accent-strong max-sm:w-full max-sm:justify-center"
            >
              {p.phase === "soon" ? "Pre-register" : "Open listing"}
              <ExternalIcon />
            </a>
          )}
        </div>
        {hasDates ? (
          <div className="mt-5 border-t border-edge pt-4">
            <DateTrack app={app} now={now} size="detail" />
          </div>
        ) : (
          <p className="mt-3 text-sm text-ink-muted">
            <button onClick={onEdit} className="text-accent hover:text-accent-strong">
              Add when it opens and closes
            </button>{" "}
            to get reminders.
          </p>
        )}
        {!safeUrl && (
          <div className="mt-4 border-t border-edge pt-4">
            <AddLink key={app.id} app={app} />
          </div>
        )}
      </div>

      {/* This round is over: carry it forward to next year's intake. */}
      {canWatchNextYear(app, now) &&
        (follower ? (
          <button
            onClick={() => onOpen(follower.id)}
            className="mt-3 flex w-full items-center gap-3 rounded-xl border border-edge bg-surface px-4 py-3 text-left text-sm transition-colors hover:border-edge-strong"
          >
            <RepeatIcon />
            <span className="min-w-0 flex-1 text-ink">
              You&apos;re watching {nextYear ? `the ${nextYear + 1} intake` : "next year's intake"}
              {follower.opensDate ? ` · opens ${follower.datesEstimated ? "≈ " : ""}${shortDay(follower.opensDate, now)}` : ""}
            </span>
            <span className="shrink-0 text-accent">Open →</span>
          </button>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-edge bg-surface px-4 py-3.5">
            <span className="text-ink-muted"><RepeatIcon /></span>
            <span className="min-w-0 flex-1 basis-60 text-sm">
              <span className="block font-medium text-ink">Most programs run every year</span>
              <span className="block text-ink-muted">
                Keep this one for next year, with its dates moved on a year. You confirm them when the new listing is out.
              </span>
            </span>
            <button
              onClick={() => void watchNext()}
              className="shrink-0 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-bg transition-colors hover:bg-accent-strong"
            >
              {nextYear ? `Watch the ${nextYear + 1} intake` : "Watch next year's intake"}
            </button>
          </div>
        ))}

      {/* Housekeeping, kept quiet. */}
      <div className="mt-3 flex items-center gap-1">
        <button
          onClick={onEdit}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-raised hover:text-ink"
        >
          <PencilIcon />
          Edit details
        </button>
        <button
          onClick={async () => {
            await applicationRepo.removeWithUndo(app.id);
            onRemoved();
          }}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-ink-muted transition-colors hover:bg-danger/10 hover:text-danger"
        >
          <TrashIcon />
          Remove
        </button>
      </div>

      {/* Then: your steps, the listing itself, and everything else. */}
      <div className="mt-3 border-t border-edge" />
      <Checklist key={`c-${app.id}`} app={app} now={now} />
      <Description app={app} />

      <section className="mt-8" aria-labelledby="facts-h">
        <h3 id="facts-h" className="text-lg font-semibold">Opportunity details</h3>
        <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2">
          <Fact label="Type" value={app.jobType} />
          <Fact label="Vacancies" value={app.vacancies} />
          <Fact label="Pay" value={app.pay} />
          <Fact label="Starts" value={app.startWindow} />
          <Fact label="Hiring students from" value={app.hiringFrom} />
          <Fact label="Tracker status" value={statusWord(app)} />
        </dl>
      </section>

      <NotesBox key={`n-${app.id}`} app={app} />

      <p className="mt-8 border-t border-edge pt-4 text-xs text-ink-faint">
        {app.source ? `Saved from ${app.source}. ` : ""}This is your own copy of the listing. The link above goes back to the original.
      </p>
    </article>
  );
}

const statusWord = (a: Application) =>
  ({
    draft: "Draft · not applied yet",
    applied: "Applied",
    "interview-scheduled": "Interview scheduled",
    "offer-extended": "Offer",
    rejected: "Rejected",
  })[a.status] ?? a.status;

/* ── add / edit form ───────────────────────────────────────────────────── */

interface Draft {
  role: string;
  company: string;
  jobUrl: string;
  opensDate: string;
  deadline: string;
  pay: string;
  startWindow: string;
  locations: string;
  jobType: string;
  hiringFrom: string;
  vacancies: string;
  track: RoleTrack;
  jobDescription: string;
}

const draftOf = (a?: Application): Draft => ({
  role: a?.role ?? "",
  company: a?.company ?? "",
  jobUrl: a?.jobUrl ?? "",
  opensDate: a?.opensDate ?? "",
  deadline: a?.deadline ?? "",
  pay: a?.pay ?? "",
  startWindow: a?.startWindow ?? "",
  locations: a?.locations ?? "",
  jobType: a?.jobType ?? "",
  hiringFrom: a?.hiringFrom ?? "",
  vacancies: a?.vacancies ?? "",
  track: a?.track ?? "engineering",
  jobDescription: a?.jobDescription ?? "",
});

/** The fields behind "More details". */
const MORE_KEYS: (keyof Draft)[] = ["pay", "startWindow", "locations", "jobType", "vacancies", "hiringFrom"];

function OpeningForm({
  existing,
  season,
  onDone,
  onCancel,
}: {
  existing?: Application;
  season: number;
  onDone: (id: number) => void;
  onCancel: () => void;
}) {
  const [d, setD] = useState<Draft>(() => draftOf(existing));
  const [pasted, setPasted] = useState("");
  const [note, setNote] = useState<string | null>(null);
  /** Fields the paste filled, marked until the user touches them. */
  const [filled, setFilled] = useState<Set<keyof Draft>>(new Set());
  const [more, setMore] = useState(() => !!existing && MORE_KEYS.some((k) => !!draftOf(existing)[k]));
  /** This opening's own logo; a logo another row of the company has shows otherwise. */
  const [logo, setLogo] = useState<Blob | undefined>(existing?.companyLogo);
  const [logoError, setLogoError] = useState<string | null>(null);
  /** Disciplines: what was saved, else what the listing names (marked until touched). */
  const [discs, setDiscs] = useState<string[]>(
    () => existing?.disciplines ?? (existing ? disciplinesOf(existing) : []),
  );
  const [discsFromListing, setDiscsFromListing] = useState(
    () => !!existing && !existing.disciplines && disciplinesOf(existing).length > 0,
  );
  const [discsTouched, setDiscsTouched] = useState(false);
  const toggleDisc = (label: string) => {
    setDiscs((xs) => (xs.includes(label) ? xs.filter((x) => x !== label) : [...xs, label]));
    setDiscsFromListing(false);
    setDiscsTouched(true);
  };
  const sharedLogo = useLogo(d.company);
  const fileRef = useRef<HTMLInputElement>(null);
  const takeLogo = async (file: File | Blob | undefined) => {
    const out = await toLogo(file);
    if (typeof out === "string") return setLogoError(out);
    setLogoError(null);
    setLogo(out);
  };
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => {
    setD((x) => ({ ...x, [k]: v }));
    setFilled((f) => {
      if (!f.has(k)) return f;
      const n = new Set(f);
      n.delete(k);
      return n;
    });
  };

  const fill = () => {
    const found = parseListing(pasted);
    const keys = Object.keys(found) as (keyof typeof found)[];
    const got = new Set<keyof Draft>();
    setD((x) => {
      const next = { ...x };
      for (const k of keys) {
        // Only blanks: what you've typed is never overwritten by a guess.
        if (!next[k as keyof Draft]) {
          (next as Record<string, string>)[k] = found[k] as string;
          got.add(k as keyof Draft);
        }
      }
      if (!next.jobDescription.trim()) next.jobDescription = pasted.trim();
      return next;
    });
    setFilled(got);
    if (discs.length === 0) {
      const found2 = detectDisciplines(found.role ?? d.role, pasted);
      if (found2.length) {
        setDiscs(found2);
        setDiscsFromListing(true);
      }
    }
    if (keys.some((k) => MORE_KEYS.includes(k as keyof Draft))) setMore(true);
    setNote(
      keys.length === 0
        ? "Couldn't find any labelled details in that text. The whole text is kept as the listing; fill the fields in by hand."
        : `Filled ${keys.length} field${keys.length === 1 ? "" : "s"}, marked “from the listing” below. Check each one: it reads plain text, it doesn't understand it.`,
    );
  };

  const canSave = d.role.trim() !== "" || d.company.trim() !== "";
  const save = async () => {
    const fields = {
      role: d.role.trim(),
      company: d.company.trim(),
      track: d.track,
      jobUrl: d.jobUrl.trim() || undefined,
      opensDate: d.opensDate || undefined,
      deadline: d.deadline || undefined,
      pay: d.pay.trim() || undefined,
      startWindow: d.startWindow.trim() || undefined,
      locations: d.locations.trim() || undefined,
      jobType: d.jobType.trim() || undefined,
      hiringFrom: d.hiringFrom.trim() || undefined,
      vacancies: d.vacancies.trim() || undefined,
      jobDescription: d.jobDescription.trim() || undefined,
      // undefined removes it (Dexie drops undefined keys on update)
      companyLogo: logo,
      // Estimated dates stay flagged until you change one (or confirm them in the detail).
      datesEstimated:
        existing?.datesEstimated && (d.opensDate || undefined) === existing.opensDate && (d.deadline || undefined) === existing.deadline
          ? true
          : undefined,
      // Saved once chosen (or cleared); left unset, cards keep reading the listing.
      disciplines: discs.length > 0 || discsTouched ? discs : existing?.disciplines,
    };
    if (existing) {
      await applicationRepo.update(existing.id, {
        ...fields,
        // Re-stamp only when the saved text actually changed.
        ...(fields.jobDescription !== existing.jobDescription
          ? { jobCapturedAt: fields.jobDescription ? new Date().toISOString() : undefined }
          : {}),
      });
      onDone(existing.id);
    } else {
      const id = await applicationRepo.add({
        ...fields,
        status: "draft",
        season,
        watching: true,
        source: /prosple/i.test(fields.jobUrl ?? "") ? "Prosple" : undefined,
        jobCapturedAt: fields.jobDescription ? new Date().toISOString() : undefined,
        checklist: defaultChecklist(),
      });
      onDone(id);
    }
  };

  const field = (label: string, k: keyof Draft, props: { placeholder?: string; type?: string } = {}) => (
    <div>
      <label className={labelCls} htmlFor={`f-${k}`}>
        {label}
        {filled.has(k) && <span className="tracking-normal text-accent normal-case">from the listing</span>}
      </label>
      <input
        id={`f-${k}`}
        type={props.type ?? "text"}
        value={d[k]}
        onChange={(e) => set(k, e.target.value as never)}
        placeholder={props.placeholder}
        className={`${inputCls} ${filled.has(k) ? "border-accent/60 bg-accent-dim/40" : ""}`}
      />
    </div>
  );

  const moreCount = MORE_KEYS.filter((k) => !!d[k]).length;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (canSave) void save();
      }}
      // A copied logo pasted anywhere in the form becomes the logo (text pastes are untouched).
      onPaste={(e) => {
        const img = [...e.clipboardData.files].find((x) => x.type.startsWith("image/"));
        if (img && !e.clipboardData.getData("text/plain")) {
          e.preventDefault();
          void takeLogo(img);
        }
      }}
      className="space-y-4"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{existing ? "Edit opening" : "Add an opening"}</h2>
        <button type="button" onClick={onCancel} className="text-sm text-ink-muted hover:text-ink">
          Cancel
        </button>
      </div>

      {!existing && (
        <div className="rounded-xl border border-edge bg-panel p-3.5">
          <label className={labelCls} htmlFor="paste">1 · Paste the listing (optional)</label>
          <textarea
            id="paste"
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            rows={4}
            placeholder="Open the listing, select the page (Ctrl/⌘+A), copy, and paste it here."
            className={`${inputCls} resize-y bg-surface`}
          />
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={fill}
              disabled={!pasted.trim()}
              className="rounded-lg bg-accent-dim px-3.5 py-2 text-sm font-medium text-accent-strong transition-colors hover:bg-accent hover:text-bg disabled:opacity-40"
            >
              Fill in the fields
            </button>
            <span className="text-xs text-ink-faint">Stays in your browser. Nothing is sent anywhere.</span>
          </div>
          {note && <p className="mt-2 text-xs text-ink-muted">{note}</p>}
        </div>
      )}

      {!existing && <p className={labelCls}>2 · Check the essentials</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {field("Role", "role", { placeholder: "2027 Engineering Internship" })}
        {field("Company", "company", { placeholder: "Company name" })}
      </div>
      <div className="flex items-center gap-3">
        <CompanyTile company={d.company || "?"} logo={logo} size="size-12" />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="rounded-lg border border-edge-strong px-3 py-1.5 text-sm text-ink transition-colors hover:border-accent"
            >
              {logo ? "Change logo" : "Add the company logo"}
            </button>
            {logo && (
              <button type="button" onClick={() => setLogo(undefined)} className="text-sm text-ink-muted hover:text-danger">
                Remove
              </button>
            )}
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                void takeLogo(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
          <p className={`mt-1 text-xs ${logoError ? "text-danger" : "text-ink-faint"}`}>
            {logoError ??
              (logo
                ? "Saved with this opening, and shown for every row of this company."
                : sharedLogo
                  ? `Using the logo you saved for ${d.company}.`
                  : "Optional. Pick an image, or copy one and paste it here.")}
          </p>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {field("Applications open", "opensDate", { type: "date" })}
        {field("Apply by", "deadline", { type: "date" })}
      </div>
      {field("Link to the listing", "jobUrl", { placeholder: "https://…", type: "url" })}

      <fieldset>
        <legend className={labelCls}>
          Suits which disciplines
          {discsFromListing && <span className="tracking-normal text-accent normal-case">from the listing</span>}
        </legend>
        <div className="flex flex-wrap gap-1.5">
          {[...DISCIPLINES.map((x) => x.label), ...discs.filter((x) => !DISCIPLINES.some((y) => y.label === x))].map((label) => {
            const on = discs.includes(label);
            return (
              <button
                key={label}
                type="button"
                data-inline
                aria-pressed={on}
                onClick={() => toggleDisc(label)}
                className={`rounded-full border px-3 py-1 text-xs transition-colors max-md:py-2 ${
                  on ? "border-accent bg-accent-dim text-accent-strong" : "border-edge-strong text-ink-muted hover:text-ink"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="rounded-xl border border-edge">
        <button
          type="button"
          onClick={() => setMore((m) => !m)}
          aria-expanded={more}
          className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left text-sm text-ink"
        >
          <span>
            More details
            <span className="ml-2 text-ink-faint">
              {moreCount > 0 ? `${moreCount} filled` : "pay, start date, location, field…"}
            </span>
          </span>
          <svg viewBox="0 0 24 24" aria-hidden className={`size-4 shrink-0 fill-none stroke-current text-ink-muted transition-transform ${more ? "rotate-180" : ""}`} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
        {more && (
          <div className="space-y-4 border-t border-edge p-3.5">
            <div className="grid gap-4 sm:grid-cols-2">
              {field("Pay", "pay", { placeholder: "AUD 40–50 / hour" })}
              {field("Starts", "startWindow", { placeholder: "1 Nov 2027 – 30 Nov 2027" })}
            </div>
            {field("Locations", "locations", { placeholder: "Brisbane, Adelaide, Melbourne, Perth" })}
            <div className="grid gap-4 sm:grid-cols-2">
              {field("Type", "jobType", { placeholder: "Internship" })}
              {field("Vacancies", "vacancies", { placeholder: "5–10 vacancies" })}
            </div>
            {field("Hiring students from", "hiringFrom", { placeholder: "Engineering & Mathematics (+2 more)" })}
            <div>
              <label className={labelCls} htmlFor="f-track">Track</label>
              <select
                id="f-track"
                value={d.track}
                onChange={(e) => set("track", e.target.value as RoleTrack)}
                className={inputCls}
              >
                <option value="engineering">Engineering</option>
                <option value="retail">Retail</option>
                <option value="hospitality">Hospitality</option>
              </select>
            </div>
          </div>
        )}
      </div>

      <div>
        <label className={labelCls} htmlFor="f-desc">The listing, kept for later</label>
        <textarea
          id="f-desc"
          value={d.jobDescription}
          onChange={(e) => set("jobDescription", e.target.value)}
          rows={5}
          placeholder="Paste the full description so you still have it when the page is taken down."
          className={`${inputCls} resize-y`}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={!canSave}
          className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-bg transition-[background-color,opacity] hover:bg-accent-strong disabled:opacity-40"
        >
          {existing ? "Save changes" : "Add to watchlist"}
        </button>
        {!canSave && <p className="text-xs text-ink-faint">Give it a role or a company to save it.</p>}
      </div>
    </form>
  );
}

/* ── page ──────────────────────────────────────────────────────────────── */

type Editing = "new" | number | null;

export default function WatchlistPage() {
  const allApps = useLiveQuery(() => applicationRepo.list(), []);
  const isDesktop = useIsDesktop();
  const [field, setField] = useField();

  // "Today" for phases; re-read when the tab comes back so a day-old tab is right.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const onShow = () => document.visibilityState === "visible" && setNow(new Date());
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, []);

  const [status, setStatus] = useState<StatusFilter>("all");
  const [type, setType] = useState("all");
  const [place, setPlace] = useState("all");
  const [sort, setSort] = useState<SortKey>("next");
  const [view, setView] = useState<View>("list");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [editing, setEditing] = useState<Editing>(null);

  const watched = useMemo(() => (allApps ?? []).filter((a) => a.watching), [allApps]);
  const logos = useMemo(() => {
    const m = new Map<string, Blob>();
    for (const a of allApps ?? []) if (a.companyLogo && a.company) m.set(issuerKey(a.company), a.companyLogo);
    return m;
  }, [allApps]);
  const season = useMemo(() => seasonInfo(allApps ?? []).current, [allApps]);

  const types = useMemo(
    () => [...new Set(watched.map((a) => a.jobType?.trim()).filter(Boolean) as string[])].sort(),
    [watched],
  );
  const places = useMemo(
    () =>
      [
        ...new Set(
          watched.flatMap((a) => (a.locations ?? "").split(",").map((s) => s.trim()).filter(Boolean)),
        ),
      ].sort(),
    [watched],
  );
  const fieldOptions = useMemo(
    () =>
      [...new Set([...COMMON_FIELDS, ...watched.flatMap((a) => fieldsOf(a.hiringFrom)), ...(field ? [field] : [])])].sort(),
    [watched, field],
  );

  /** Everything except the status filter — the counts on the status pill/chips follow the rest. */
  const base = useMemo(() => {
    const q = search.trim().toLowerCase();
    return watched.filter(
      (a) =>
        (type === "all" || a.jobType?.trim() === type) &&
        (place === "all" || (a.locations ?? "").split(",").some((s) => s.trim() === place)) &&
        (!field || fitOf(a.hiringFrom, field) !== "no") &&
        (q === "" || `${a.company} ${a.role} ${a.locations ?? ""} ${a.hiringFrom ?? ""}`.toLowerCase().includes(q)),
    );
  }, [watched, type, place, field, search]);

  const rows = useMemo(() => {
    const list = base.filter((a) => matchesStatus(a, status, now));
    // Finished business sinks: submitted and closed after everything live.
    const rank = (a: Application) => {
      const p = phaseOf(a, now).phase;
      return p === "submitted" ? 2 : p === "closed" ? 3 : 0;
    };
    return list.sort((a, b) => {
      if (sort === "added") return a.createdAt < b.createdAt ? 1 : -1;
      const key = (x: Application) =>
        sort === "opens" ? (x.opensDate ?? "9999") : sort === "closes" ? (x.deadline ?? "9999") : nextDate(x, now);
      return rank(a) - rank(b) || (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0);
    });
  }, [base, status, sort, now]);

  const counts = useMemo(() => {
    const c: Record<StatusFilter, number> = { all: base.length, soon: 0, open: 0, closing: 0, submitted: 0, closed: 0 };
    for (const a of base) {
      const p = phaseOf(a, now).phase;
      if (p === "soon") c.soon++;
      if (p === "open" || p === "closing") c.open++;
      if (p === "closing") c.closing++;
      if (p === "submitted") c.submitted++;
      if (p === "closed") c.closed++;
    }
    return c;
  }, [base, now]);

  const hiddenByField = field ? watched.filter((a) => fitOf(a.hiringFrom, field) === "no").length : 0;
  const filtering = rows.length !== watched.length;
  const clearFilters = () => {
    setStatus("all");
    setType("all");
    setPlace("all");
    setSearch("");
  };

  // Desktop always shows something in the detail pane; phones only when tapped.
  const selected =
    rows.find((a) => a.id === selectedId) ?? (isDesktop && editing === null ? rows[0] : undefined);
  const editingApp = typeof editing === "number" ? watched.find((a) => a.id === editing) : undefined;

  const afterSave = (id: number) => {
    setEditing(null);
    setSelectedId(id);
    setPhoneOpen(true);
    // A new opening should be visible, whatever filter was on.
    clearFilters();
  };

  const next = watched
    .map((a) => ({ a, p: phaseOf(a, now) }))
    .filter((x) => x.p.phase === "soon" && x.p.days !== null)
    .sort((x, y) => (x.p.days ?? 0) - (y.p.days ?? 0))[0];
  const closingSoon = watched.filter((a) => phaseOf(a, now).phase === "closing").length;

  const sub =
    allApps === undefined
      ? "Loading…"
      : watched.length === 0
        ? "Postings you're keeping an eye on"
        : [
            `${watched.length} saved`,
            closingSoon ? `${closingSoon} closing soon` : null,
            next ? `next opens ${shortDay(next.a.opensDate, now)}` : null,
          ]
            .filter(Boolean)
            .join(" · ");

  const form = (
    <OpeningForm
      key={editing === "new" ? "new" : String(editing)}
      existing={editingApp}
      season={season}
      onDone={afterSave}
      onCancel={() => setEditing(null)}
    />
  );

  /** Next year's intake of an opening, if one was carried forward from it. */
  const followerOf = (id: number) => (allApps ?? []).find((x) => x.followsId === id);

  const select = (id: number) => {
    // Picked from the strip or a link while a filter hides it: show everything.
    if (!rows.some((a) => a.id === id)) {
      clearFilters();
      setField("");
    }
    setSelectedId(id);
    setEditing(null);
    setPhoneOpen(true);
  };

  /* ── phone: a tapped opening opens full-screen ──────────────────────── */
  if (!isDesktop && phoneOpen && selected && editing === null) {
    return (
      <LogoContext.Provider value={logos}>
      <div className="mx-auto max-w-2xl p-5">
        <button
          onClick={() => setPhoneOpen(false)}
          className="mb-4 inline-flex min-h-11 items-center gap-1 text-[15px] text-accent"
        >
          <svg viewBox="0 0 24 24" aria-hidden className="size-5 fill-none stroke-current" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 6l-6 6 6 6" />
          </svg>
          All openings
        </button>
        <OpeningDetail
          app={selected}
          now={now}
          field={field}
          follower={followerOf(selected.id)}
          onOpen={select}
          onEdit={() => setEditing(selected.id)}
          onRemoved={() => {
            setPhoneOpen(false);
            setSelectedId(null);
          }}
        />
      </div>
      </LogoContext.Provider>
    );
  }

  const fieldPill = (grow: boolean) => (
    <PillSelect
      grow={grow}
      label="Field"
      value={field || "any"}
      onChange={(v) => setField(v === "any" ? "" : v)}
      icon={<CapIcon />}
      options={[{ value: "any", label: "Any" }, ...fieldOptions.map((f) => ({ value: f, label: f }))]}
    />
  );

  return (
    <LogoContext.Provider value={logos}>
    <div className="mx-auto flex max-w-[1500px] flex-col gap-4 p-5 lg:h-full">
      {/* phones: large title, + adds */}
      <PhoneTitle title="Watchlist" sub={sub} onAdd={() => setEditing("new")} addLabel="Add an opening" />

      {/* desktop header */}
      <header className="flex items-end justify-between gap-4 max-md:hidden">
        <div>
          <h2 className="text-2xl font-bold tracking-[-0.02em]">Watchlist</h2>
          <p className="mt-1 text-sm text-ink-muted">{sub}</p>
        </div>
        <div className="flex items-center gap-2">
          {watched.length > 0 && (
            <>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search company, role, place…"
                aria-label="Search the watchlist"
                className="h-10 w-48 rounded-full border border-edge-strong bg-panel px-4 text-sm text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none xl:w-60"
              />
              <ViewSwitch view={view} onChange={setView} className="h-10 w-44" />
            </>
          )}
          <button
            onClick={() => setEditing("new")}
            // Same size and shape as the List/Timeline switch beside it.
            className="inline-flex h-10 w-44 items-center justify-center rounded-full bg-accent text-sm font-semibold text-bg transition-colors hover:bg-accent-strong"
          >
            + Add an opening
          </button>
        </div>
      </header>

      {watched.length > 0 && <ThisWeek apps={watched} now={now} onSelect={select} />}

      {watched.length > 0 && (
        <>
          {/* phones: status chips, then field, view and search */}
          <ChipRow
            label="Show"
            value={status}
            onChange={setStatus}
            className="md:hidden"
            options={STATUS_OPTIONS.map((o) => ({ ...o, count: counts[o.value] }))}
          />
          <div className="flex items-center gap-2 md:hidden">
            {fieldPill(true)}
            <ViewSwitch view={view} onChange={setView} className="shrink-0" />
          </div>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, role, place"
            aria-label="Search the watchlist"
            className="w-full rounded-xl border border-edge-strong bg-panel px-4 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none md:hidden"
          />

          {/* desktop: filter pills like the job board's */}
          <div className="flex flex-wrap items-center gap-2 max-md:hidden">
            <PillSelect
              label="Status"
              value={status}
              onChange={(v) => setStatus(v as StatusFilter)}
              options={STATUS_OPTIONS.map((o) => ({
                value: o.value,
                label: o.value === "all" ? `All (${counts.all})` : `${o.label} (${counts[o.value]})`,
              }))}
            />
            {fieldPill(false)}
            {types.length > 0 && (
              <PillSelect
                label="Type"
                value={type}
                onChange={setType}
                options={[{ value: "all", label: "Any" }, ...types.map((t) => ({ value: t, label: t }))]}
              />
            )}
            {places.length > 0 && (
              <PillSelect
                label="Location"
                value={place}
                onChange={setPlace}
                options={[{ value: "all", label: "Anywhere" }, ...places.map((t) => ({ value: t, label: t }))]}
              />
            )}
            {view === "list" && (
              <PillSelect
                label="Sort"
                value={sort}
                onChange={(v) => setSort(v as SortKey)}
                options={[
                  { value: "next", label: "Next date" },
                  { value: "opens", label: "Opens soonest" },
                  { value: "closes", label: "Closes soonest" },
                  { value: "added", label: "Recently added" },
                ]}
              />
            )}
          </div>

          {/* What's hidden, and the way back — one line, only when it matters. */}
          {(filtering || hiddenByField > 0) && (
            <p className="-mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
              <span className="font-mono">
                Showing {rows.length} of {watched.length}
              </span>
              {hiddenByField > 0 && (
                <span>
                  {hiddenByField} hidden: the listing doesn&apos;t name {field}.{" "}
                  <button className="text-accent hover:text-accent-strong" onClick={() => setField("")}>
                    Show all fields
                  </button>
                </span>
              )}
              {(status !== "all" || type !== "all" || place !== "all" || search) && (
                <button className="text-accent hover:text-accent-strong" onClick={clearFilters}>
                  Clear filters
                </button>
              )}
            </p>
          )}
        </>
      )}

      {allApps === undefined ? null : watched.length === 0 ? (
        <EmptyState
          now={now}
          onAdd={() => setEditing("new")}
          showFormInline={isDesktop && editing !== null ? form : null}
        />
      ) : (
        <div
          className={`grid grid-cols-[minmax(0,1fr)] gap-4 lg:min-h-0 lg:flex-1 ${
            view === "timeline" ? "lg:grid-cols-[7fr_minmax(380px,5fr)]" : "lg:grid-cols-[minmax(360px,5fr)_7fr]"
          }`}
        >
          {/* list or timeline */}
          <div className="lg:min-h-0 lg:overflow-y-auto lg:pr-1">
            {rows.length === 0 ? (
              <p className="rounded-xl border border-edge bg-surface p-5 text-sm text-ink-muted">
                Nothing matches those filters.{" "}
                <button
                  className="text-accent hover:text-accent-strong"
                  onClick={() => {
                    clearFilters();
                    setField("");
                  }}
                >
                  Show everything
                </button>
              </p>
            ) : view === "timeline" ? (
              <Timeline rows={rows} now={now} selectedId={isDesktop ? selected?.id : undefined} onSelect={select} />
            ) : (
              <ul className="space-y-3">
                {rows.map((a) => (
                  <li key={a.id}>
                    <OpeningCard
                      app={a}
                      now={now}
                      field={field}
                      selected={selected?.id === a.id && isDesktop}
                      onSelect={() => select(a.id)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* detail / form — desktop only; phones use the full-screen view and the sheet */}
          <div className="rounded-xl border border-edge bg-surface p-6 max-lg:hidden lg:min-h-0 lg:overflow-y-auto">
            {editing !== null ? (
              form
            ) : selected ? (
              <OpeningDetail
                key={selected.id}
                app={selected}
                now={now}
                field={field}
                follower={followerOf(selected.id)}
          onOpen={select}
          onEdit={() => setEditing(selected.id)}
                onRemoved={() => setSelectedId(null)}
              />
            ) : (
              <p className="text-sm text-ink-muted">Pick an opening to see it in full.</p>
            )}
          </div>
        </div>
      )}

      {/* phones (and tablets): the form is a sheet */}
      <BottomSheet
        open={!isDesktop && editing !== null}
        onClose={() => setEditing(null)}
        label={editing === "new" ? "Add an opening" : "Edit opening"}
        hideFrom="lg:hidden"
      >
        {!isDesktop && editing !== null && <div className="px-5 pb-8">{form}</div>}
      </BottomSheet>
    </div>
    </LogoContext.Provider>
  );
}

/** What a saved opening looks like — a made-up example, clearly labelled. */
function exampleOpening(now: Date): Application {
  const iso = (days: number) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 260);
  return {
    id: -1,
    company: "Northwind Engineering",
    role: "Summer Vacation Program, Mechanical",
    track: "engineering",
    status: "draft",
    watching: true,
    opensDate: iso(40),
    deadline: iso(75),
    startWindow: `${start.getDate()} ${MONTH_SHORT[start.getMonth()]} ${start.getFullYear()}`,
    locations: "Melbourne, Geelong",
    pay: "AUD 38 / hour",
    hiringFrom: "Engineering & Mathematics",
    checklist: defaultChecklist().map((s, i) => ({ ...s, done: i === 0 })),
    createdAt: "",
    updatedAt: "",
  } as Application;
}

function EmptyState({
  now,
  onAdd,
  showFormInline,
}: {
  now: Date;
  onAdd: () => void;
  showFormInline: ReactNode;
}) {
  if (showFormInline)
    return <div className="mx-auto w-full max-w-2xl rounded-xl border border-edge bg-surface p-6">{showFormInline}</div>;
  return (
    <div className="mx-auto mt-4 grid w-full max-w-4xl items-center gap-8 md:grid-cols-[1fr_minmax(280px,360px)]">
      <div>
        <h3 className="text-xl font-semibold tracking-tight">Keep postings that haven’t opened yet</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">
          Found a role that opens in a couple of months? Save it here with its dates and listing text. You’ll get a
          reminder when applications open and before they close, a checklist to work through, and it shows in your
          Tracker as a draft.
        </p>
        <ol className="mt-5 space-y-3">
          {[
            ["Copy the listing", "Open it, select the page, copy."],
            ["Paste it into the add form", "It fills in the dates and details it can read."],
            ["Check, save, tick off", "Your steps show when each one is due."],
          ].map(([t, s], i) => (
            <li key={t} className="flex gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent-dim font-mono text-xs font-semibold text-accent-strong">
                {i + 1}
              </span>
              <span>
                <span className="block text-sm font-medium text-ink">{t}</span>
                <span className="block text-sm text-ink-muted">{s}</span>
              </span>
            </li>
          ))}
        </ol>
        <button
          onClick={onAdd}
          className="mt-6 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-bg transition-colors hover:bg-accent-strong"
        >
          Add your first opening
        </button>
      </div>
      <div aria-hidden className="relative">
        <span className="absolute -top-2.5 left-4 z-10 rounded-full border border-edge-strong bg-surface px-2.5 py-0.5 font-mono text-[10px] tracking-widest text-ink-faint uppercase">
          Example
        </span>
        <div className="pointer-events-none rotate-[-1.5deg] opacity-90">
          <OpeningCard app={exampleOpening(now)} now={now} field="" selected={false} example />
        </div>
      </div>
    </div>
  );
}
