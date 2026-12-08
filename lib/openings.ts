import { daysUntil, parseLocalDate } from "./actions";
import type { Application, ChecklistItem } from "./types";

/**
 * Watchlist logic (§7.48): where a saved posting is in its life, how that
 * reads to a person, and a local parser that fills the add form from pasted
 * listing text.
 *
 * Nothing here is sent anywhere. The parser is plain pattern matching on text
 * the user pasted; it only ever pre-fills fields the user then reviews, and a
 * field it can't find is left blank rather than guessed.
 */

/* ── Checklist ─────────────────────────────────────────────────────────── */

/** The submit step's id — ticking it moves the application to Applied. */
export const SUBMIT_STEP_ID = "submit";

export function defaultChecklist(): ChecklistItem[] {
  return [
    { id: "remind", text: "Pre-register or set a reminder for when it opens", done: false },
    { id: "cv", text: "Tailor my CV to the role", done: false },
    { id: "cover", text: "Write the cover letter", done: false },
    { id: SUBMIT_STEP_ID, text: "Submit the application", done: false },
    { id: "prep", text: "Prepare for tests and interviews", done: false },
  ];
}

export const newStepId = () => `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/* ── Dates ─────────────────────────────────────────────────────────────── */

const MONTHS = [
  "jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec",
];
const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** "5 Apr 2027" or "5 April 2027" → "2027-04-05"; anything else → undefined. */
export function toIsoDate(text: string | undefined): string | undefined {
  const m = /(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})\.?,?\s+(\d{4})/.exec(text ?? "");
  if (!m) return undefined;
  const month = MONTHS.indexOf(m[2].slice(0, 3).toLowerCase());
  const day = Number(m[1]);
  if (month < 0 || day < 1 || day > 31) return undefined;
  return `${m[3]}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** "2027-04-05" → "5 Apr 2027" (built by hand: locales disagree on "Sept"). */
export function showDate(iso: string | undefined): string {
  const d = parseLocalDate(iso);
  if (!d) return "";
  return `${d.getDate()} ${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
}

/** "in 2 months", "in 3 weeks", "in 5 days", "tomorrow", "today". */
export function inWords(days: number): string {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days < 14) return `in ${days} days`;
  if (days < 45) return `in ${Math.round(days / 7)} weeks`;
  const months = Math.round(days / 30.4);
  return `in ${months} month${months === 1 ? "" : "s"}`;
}

/* ── Where a posting is in its life ────────────────────────────────────── */

export type Phase = "soon" | "open" | "closing" | "closed" | "submitted" | "undated";

export interface PhaseInfo {
  phase: Phase;
  /** The chip text: "Opening in 2 months", "Closes in 5 days" … */
  label: string;
  /** Days until it opens (soon) or closes (open/closing); null otherwise. */
  days: number | null;
}

export const CLOSING_SOON_DAYS = 14;

export function phaseOf(a: Application, now: Date = new Date()): PhaseInfo {
  if (a.status !== "draft") {
    const label =
      a.status === "applied"
        ? "Applied"
        : a.status === "interview-scheduled"
          ? "Interview"
          : a.status === "offer-extended"
            ? "Offer"
            : "Closed out";
    return { phase: "submitted", label, days: null };
  }
  const opens = parseLocalDate(a.opensDate);
  const closes = parseLocalDate(a.deadline);
  const toOpen = opens ? daysUntil(opens, now) : null;
  const toClose = closes ? daysUntil(closes, now) : null;

  if (toOpen !== null && toOpen > 0)
    return { phase: "soon", label: `Opening ${inWords(toOpen)}`, days: toOpen };
  if (toClose !== null && toClose < 0) return { phase: "closed", label: "Closed", days: toClose };
  if (toClose !== null) {
    return toClose <= CLOSING_SOON_DAYS
      ? { phase: "closing", label: `Closes ${inWords(toClose)}`, days: toClose }
      : { phase: "open", label: "Open now", days: toClose };
  }
  if (toOpen !== null) return { phase: "open", label: "Open now", days: null };
  return { phase: "undated", label: "No dates yet", days: null };
}

/* ── Pasted listing → fields ───────────────────────────────────────────── */

export interface ParsedListing {
  role?: string;
  company?: string;
  opensDate?: string;
  deadline?: string;
  pay?: string;
  startWindow?: string;
  vacancies?: string;
  locations?: string;
  jobType?: string;
  hiringFrom?: string;
  jobUrl?: string;
}

const CITIES = [
  "Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide", "Canberra",
  "Hobart", "Darwin", "Newcastle", "Gold Coast", "Geelong", "Wollongong",
  "Remote", "Australia",
];

const DATE = String.raw`\d{1,2}(?:st|nd|rd|th)?\s+[A-Za-z]{3,9}\.?,?\s+\d{4}`;

/**
 * Reads a job board listing pasted as plain text. Looks for the labelled
 * facts a listing states ("Opens 1 Mar 2027", "Apply by 5 Apr 2027",
 * "AUD 40 - 50 / Hour", "Start date …", "5-10 vacancies") and a line of
 * cities. Returns only what it found.
 */
export function parseListing(raw: string): ParsedListing {
  const text = raw.replace(/\r/g, "");
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  const out: ParsedListing = {};

  const url = /https?:\/\/[^\s)]+/.exec(text);
  if (url) out.jobUrl = url[0];

  out.opensDate = toIsoDate(new RegExp(String.raw`Opens?\s*(?:on)?\s*:?\s*(${DATE})`, "i").exec(text)?.[1]);
  out.deadline = toIsoDate(
    new RegExp(String.raw`(?:Apply\s+by|Applications?\s+close[sd]?|Clos(?:es|ing)(?:\s+date)?)\s*(?:on)?\s*:?\s*(${DATE})`, "i").exec(text)?.[1],
  );

  const pay = /\b(?:AUD|A\$|\$)\s?\d[\d,.]*(?:\s*(?:-|–|to)\s*(?:AUD|A\$|\$)?\s?\d[\d,.]*)?(?:\s*k)?(?:\s*\/\s*[A-Za-z]+)?/i.exec(text);
  if (pay) out.pay = pay[0].replace(/\s+/g, " ").trim();

  const start = new RegExp(String.raw`Start\s+date\s*:?\s*(${DATE}(?:\s*(?:-|–|to)\s*${DATE})?)`, "i").exec(text);
  if (start) out.startWindow = start[1].replace(/\s*-\s*/g, " – ").replace(/\s+/g, " ");

  const vac = /(\d+(?:\s*(?:-|–)\s*\d+)?\+?\s+vacanc(?:y|ies))/i.exec(text);
  if (vac) out.vacancies = vac[1].replace(/\s*-\s*/, "–");

  const type = /(Internship(?:,\s*Clerkship or Placement)?|Graduate (?:Program|Role|Job)s?|Clerkship|Vacation (?:Work|Program)|Placement|Cadetship)/i.exec(text);
  if (type) out.jobType = type[1];

  // A line made of cities: "Brisbane, Adelaide, Melbourne, Perth".
  const cityLine = lines.find((l) => {
    const parts = l.split(/,\s*/);
    return parts.length >= 1 && l.length < 120 && parts.every((p) => CITIES.some((c) => p.toLowerCase() === c.toLowerCase())) ;
  });
  if (cityLine) out.locations = cityLine;

  const hire = /Hiring students from\s*:?\s*\n?\s*([^\n]+)/i.exec(text);
  // Keep the board's "+2 more": it says the list is longer than shown, which
  // matters for degree fit (§7.49) — engineering may be one of the hidden two.
  if (hire) out.hiringFrom = hire[1].trim().replace(/\s*\+\s*(\d+)\s+more\s*$/i, " (+$1 more)");

  // Listings put the employer under an "About <Company>" heading. The first
  // line is usually the title. Both are only a guess for the form; the user
  // reviews them.
  const about = /^About\s+(.{2,60})$/im.exec(text);
  if (about) out.company = about[1].trim();
  if (lines[0] && lines[0].length < 140 && !/^https?:/i.test(lines[0])) out.role = lines[0];

  // Drop anything not found, so a blank never overwrites a typed value.
  for (const k of Object.keys(out) as (keyof ParsedListing)[]) if (!out[k]) delete out[k];
  return out;
}

/** First letters of the company for the monogram tile. */
export function initials(name: string): string {
  const words = name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0]).toUpperCase();
}

/* ── Key dates as one ordered track ─────────────────────────────────────── */

export interface TrackPoint {
  key: "opens" | "closes" | "starts";
  label: string;
  iso: string;
}

/** Opens → Apply by → Starts, only the ones the posting states, in date order. */
export function keyDates(a: Application): TrackPoint[] {
  const pts: TrackPoint[] = [];
  if (a.opensDate) pts.push({ key: "opens", label: "Opens", iso: a.opensDate });
  if (a.deadline) pts.push({ key: "closes", label: "Apply by", iso: a.deadline });
  const start = toIsoDate(a.startWindow);
  if (start) pts.push({ key: "starts", label: "Starts", iso: start });
  return pts.sort((x, y) => x.iso.localeCompare(y.iso));
}

/** "1 Mar" this year, "1 Mar 2027" otherwise. */
export function shortDay(iso: string | undefined, now: Date = new Date()): string {
  const d = parseLocalDate(iso);
  if (!d) return "";
  const base = `${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`;
  return d.getFullYear() === now.getFullYear() ? base : `${base} ${d.getFullYear()}`;
}

/* ── When each default step is due ──────────────────────────────────────── */

/** The date a default step should be done by: reminders before it opens, the rest before it closes. */
export function stepDueIso(stepId: string, a: Application): string | undefined {
  if (stepId === "remind") return a.opensDate;
  if (stepId === "cv" || stepId === "cover" || stepId === SUBMIT_STEP_ID) return a.deadline;
  return undefined;
}

/* ── Degree fit, from the listing's own "Hiring students from" ──────────── */

export type Fit = "yes" | "maybe" | "no" | "unknown";

/** "+2 more" from the board's collapse link, as a number. */
export const moreFieldsOf = (hiringFrom?: string): number =>
  Number(/\+\s*(\d+)\s+more/i.exec(hiringFrom ?? "")?.[1] ?? 0);

/** The fields a listing names, split on commas, without the "+N more" note. */
export function fieldsOf(hiringFrom?: string): string[] {
  return (hiringFrom ?? "")
    .replace(/\(?\s*\+\s*\d+\s+more\s*\)?/gi, "")
    .split(/[,;\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * Does this posting hire from `field`? Only what the listing says:
 * named → yes; not named but the board hid some ("+2 more") → maybe;
 * not named → no; nothing saved → unknown. Never a guess.
 */
export function fitOf(hiringFrom: string | undefined, field: string): Fit {
  if (!hiringFrom?.trim()) return "unknown";
  const f = field.trim().toLowerCase();
  if (fieldsOf(hiringFrom).some((x) => x.toLowerCase().includes(f) || f.includes(x.toLowerCase())))
    return "yes";
  return moreFieldsOf(hiringFrom) > 0 ? "maybe" : "no";
}

/* ── Disciplines a posting suits (§7.51) ───────────────────────────────── */

/**
 * The disciplines the Watchlist knows, each with the short name the card
 * shows and the words that name it in a listing. Reading, not guessing: a
 * discipline is suggested only when the listing's own words name it.
 */
export const DISCIPLINES: { label: string; short: string; re: RegExp }[] = [
  { label: "Mechanical", short: "Mech eng", re: /\bmechanical\b/i },
  { label: "Electrical", short: "Elec eng", re: /\belectrical\b|\belectronics?\b|\bpower systems\b/i },
  { label: "Civil", short: "Civil eng", re: /\bcivil\b|\bstructural\b|\bgeotechnical\b/i },
  { label: "Chemical", short: "Chem eng", re: /\bchemical\b|\bprocess engineer/i },
  { label: "Mechatronics", short: "Mechatronics", re: /\bmechatronic/i },
  { label: "Aerospace", short: "Aero eng", re: /\baerospace\b|\baeronautic/i },
  { label: "Biomedical", short: "Biomed eng", re: /\bbiomedical\b/i },
  { label: "Environmental", short: "Env eng", re: /\benvironmental engineer/i },
  { label: "Mining", short: "Mining", re: /\bmining engineer|\bmetallurg|\bgeolog/i },
  { label: "Software", short: "Software", re: /\bsoftware\b|\bcomputer science\b/i },
  { label: "Data", short: "Data", re: /\bdata (?:science|scientist|analytics|analyst|engineer)|\banalytics\b/i },
  { label: "Manufacturing", short: "Manufacturing", re: /\bmanufactur/i },
  { label: "Consulting", short: "Consulting", re: /\bconsult(?:ing|ant|ancy)\b/i },
  { label: "Supply chain", short: "Supply chain", re: /\bsupply[ -]chain\b|\bprocurement\b/i },
  { label: "Logistics", short: "Logistics", re: /\blogistic/i },
  { label: "Project management", short: "Project mgmt", re: /\bproject manag/i },
  { label: "Finance", short: "Finance", re: /\bfinanc(?:e|ial)\b|\baccounting\b/i },
];

export const disciplineShort = (label: string) => DISCIPLINES.find((d) => d.label === label)?.short ?? label;

/**
 * Disciplines a listing's own words name — the role title first, then the
 * saved listing text and "Hiring students from". Never the company name
 * ("Test Mining Co" isn't a mining role by itself).
 */
export function detectDisciplines(role = "", rest = ""): string[] {
  const hits: { label: string; at: number }[] = [];
  for (const d of DISCIPLINES) {
    const inRole = d.re.exec(role);
    const inRest = inRole ? null : d.re.exec(rest);
    if (inRole) hits.push({ label: d.label, at: inRole.index });
    else if (inRest) hits.push({ label: d.label, at: 10_000 + inRest.index });
  }
  return hits.sort((a, b) => a.at - b.at).map((h) => h.label);
}

/** What to show: what you chose (even none), else what the listing names. */
export function disciplinesOf(a: Application): string[] {
  if (a.disciplines) return a.disciplines;
  return detectDisciplines(a.role, `${a.jobDescription ?? ""}\n${a.hiringFrom ?? ""}`);
}

/* ── Next year's intake (§7.52) ────────────────────────────────────────── */

/** "2027-03-01" → "2028-03-01" (29 Feb → 28 Feb). */
export function addYearIso(iso: string | undefined): string | undefined {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return undefined;
  const y = Number(iso.slice(0, 4)) + 1;
  const md = iso.slice(5) === "02-29" ? "02-28" : iso.slice(5);
  return `${y}-${md}`;
}

/** Every year in a piece of text moved on by one: "2027 Internship" → "2028 Internship". */
export const shiftYears = (text: string | undefined) =>
  text?.replace(/\b(20\d{2})\b/g, (y) => String(Number(y) + 1));

/** The intake year a role names ("2027 Engineering Internship" → 2027), if any. */
export function intakeYear(a: Application): number | undefined {
  const years = [...(a.role ?? "").matchAll(/\b(20\d{2})\b/g)].map((m) => Number(m[1]));
  return years.length ? Math.max(...years) : undefined;
}

/** Postings that have finished their round and could be watched again next year. */
export const canWatchNextYear = (a: Application, now: Date = new Date()) =>
  phaseOf(a, now).phase === "closed" || a.status === "rejected";

/**
 * Next year's intake of a posting: the same company, role and details, the
 * role's year and every date moved on by one, flagged as estimated. Only
 * what the user saved is carried — nothing is looked up. Steps start fresh;
 * the saved listing text comes along, still dated when it was captured.
 */
export function nextIntakeOf(a: Application) {
  return {
    company: a.company,
    role: shiftYears(a.role) ?? a.role,
    track: a.track,
    status: "draft" as const,
    watching: true,
    season: (a.season ?? new Date().getFullYear()) + 1,
    opensDate: addYearIso(a.opensDate),
    deadline: addYearIso(a.deadline),
    startWindow: shiftYears(a.startWindow),
    datesEstimated: true,
    followsId: a.id,
    jobUrl: a.jobUrl,
    locations: a.locations,
    pay: a.pay,
    jobType: a.jobType,
    hiringFrom: a.hiringFrom,
    disciplines: a.disciplines,
    companyLogo: a.companyLogo,
    source: a.source,
    jobDescription: a.jobDescription,
    jobCapturedAt: a.jobCapturedAt,
    checklist: defaultChecklist(),
  };
}
