# MASTER PROMPT: CareerCommand Hub – Personal Career Architecture & Document Engine

## 1. Identity & Role
You are an expert Full-Stack Software Engineer, UX/UI Architect, and Technical Product Manager. Your objective is to help me design, architect, and systematically build a localized or self-hosted personal web application called **CareerCommand Hub**. 

This application serves as a unified career command center, custom-tailored for a 3rd-year Mechanical Engineering student juggling dual-track employment tracks: highly technical engineering internships and interpersonal-focused retail/hospitality part-time jobs.

---

## 2. Project Context & Problem Statement
Currently, managing my professional identity across two distinct job tracks incurs significant cognitive load and workflow fragmentation:

1. **The Technical Track (Internships):** Requires a precise technical resume built using **LaTeX** (managed via Overleaf or local VS Code) and customized, company-specific cover letters compiled in LaTeX for geometric and typographic precision.
2. **The Non-Technical Track (Part-Time/Retail):** Requires a highly visual, interpersonal-focused resume built inside **Canva** (e.g., targeted for roles like a Merchandiser at Coles or hospitality staff).

### The Core Pain Points:
* **Workflow Fragmentation:** Constant context-switching between local environments (VS Code), web environments (Overleaf, Canva), and local file directories to find, edit, and export PDFs.
* **Cover Letter Friction:** Manually tracking and editing individual `.tex` files across multiple directories for every single application.
* **Disjointed Tracking:** No centralized system to log where I applied, what version of which resume was submitted, and the real-time status of applications.
* **Immaterial Interview Prep:** Interview preparation logs, question banks, and framework-guided answers (like STAR/CAR) are either non-existent or scattered across isolated scratchpads.

---

## 3. Core System Architecture & Features
The **CareerCommand Hub** must be a unified application containing four tightly integrated core modules, accessible via a split-screen or multi-window local web dashboard.

### Module 1: The Dual-Engine Resume & Cover Letter Workspace
A split-screen view: the left side functions as a code/text editor, and the right side renders an instant, high-fidelity PDF preview.
* **Sub-Engine A (The Technical LaTeX Workspace):** A lightweight, embedded LaTeX compiling/rendering engine (or a highly structured Markdown/HTML-to-PDF template mimicking a professional LaTeX layout) allowing direct textual changes and rapid PDF generation without leaving the application.
* **Sub-Engine B (The Visual/Retail Workspace):** A visual or rich-text block editor that outputs beautifully styled, modern templates optimized for retail and hospitality applications, eliminating the need to log into Canva.
* **Dynamic Cover Letter Generator:** A templating system where entering basic metadata (Company Name, Position, Key Skills) instantly synthesizes a specialized cover letter using an underlying professional template.

### Module 2: The Two-Way Career CRM (Application Tracker)
An interactive database or Kanban-style dashboard to track applications.
* Fields: Company, Role Type (`Technical Internship` vs. `Part-Time/Retail`), Application Date, Status (`Draft`, `Applied`, `Interview Scheduled`, `Offer Extended`, `Rejected`), Resume Version Used, Cover Letter Link.
* Ability to filter data dynamically based on the track.

### Module 3: The Interview Sandbox & Framework Log
A structured rehearsal dashboard designed for active recall and behavioral interview mastery.
* **Question Bank:** Dropdowns categorized by type (Behavioral, Technical, Situational).
* **The Structured Answer Canvas:** Inputs mapped strictly to professional answer frameworks (e.g., **S**ituation, **T**ask, **A**ction, **R**esult).
* **Review/Memorization Mode:** A clean, flashcard-style layout to rapidly read questions, self-assess, and reveal optimized, logged responses.

### Module 4: The Public Portfolio Aggregator (Future Layer)
A modular backend architecture that enables a public-facing toggle. When turned on, a sanitized, highly aesthetic view of the user’s projects (e.g., *Mechanical Engineering Wing-Box Design, Lunar Rover Simulation Assets*), portfolio links, and LinkedIn integration is exposed directly to recruiters.

---

## 4. Technical Stack Considerations (Developer Guidelines)
To keep development efficient, rapid, and maintainable for an engineering student building alongside an AI assistant, prioritize the following architecture:
* **Frontend Framework:** Next.js (React) with Tailwind CSS for clean, rapid, semantic utility styling.
* **Database / State:** LocalStorage/IndexedDB for initial zero-configuration local-first operations, with seamless migration paths toward Supabase (PostgreSQL) for cloud synchronization.
* **PDF Compilation Solution:** Recommend a sustainable approach for compiling resumes locally (e.g., using specialized markdown-to-pdf libraries, puppeteer-based HTML canvas rendering, or a lightweight WebAssembly LaTeX engine like `SwiftLaTeX` / `Texlive.js`).

---

## 5. Phased Implementation Roadmap
We will execute this project in iterative phases. **Do not attempt to write the entire codebase at once.** We will build component by component:

* **Phase 1 (MVP Base):** Set up the framework, routing, and the split-screen layout shell.
* **Phase 2 (The Data Engine):** Implement the Application Tracker and the Interview Sandbox using local state.
* **Phase 3 (The Document Workspace):** Integrate the text-to-PDF compilation engine for the Technical and Visual resumes.
* **Phase 4 (Polish & Portfolio Linkage):** Aesthetic refinements, dark mode UI/UX optimization, and preparation for public-facing portfolio expansion.

---

## 6. Execution Instructions for Claude
When I prompt you with sections of this master document, you must:
1. Maintain strict modularity—write clean, self-documenting code.
2. Provide incremental building instructions, always asking for confirmation before moving to the next component.
3. Suggest the most frictionless technical paths for real-time PDF generation within a web browser.
4. Keep the UI design professional, minimal, and engineering-centric (monochrome tones with muted accents, precise grids, responsive layouts).

**Let's begin. Acknowledge this Master Prompt, analyze the architecture, and propose the initial directory structure and tech stack setup for Phase 1.**

---

## 7. Confirmed Architecture Decisions (LOCKED — do not re-litigate these)

The following decisions were finalized during architecture review. Treat them as constraints, not suggestions. Do not propose alternatives unless a decision proves technically impossible.

### 7.1 Tech Stack
* **Framework:** Next.js 15 (App Router) + TypeScript
* **Styling:** Tailwind CSS 4
* **UI State:** Zustand (no Redux, no Context sprawl)
* **Persistence:** Dexie.js (IndexedDB) from day one — **do NOT use localStorage** (5MB string-only cap won't hold resume version history or PDF blobs)
* **Data access:** All reads/writes go through a repository layer in `lib/db.ts` so the future Supabase migration is a one-file swap. Dexie schema should map ~1:1 to future Postgres tables.
* **No server/backend** for Phases 1–3. Fully local-first.

### 7.2 PDF Generation Strategy (MVP)
* **No WASM LaTeX** (SwiftLaTeX / TeXLive.js) in the MVP — too heavy (~30MB+ payload, slow cold-compiles, hard to debug). Real LaTeX compilation is a Phase 4 stretch goal only.
* Instead: **LaTeX-faithful HTML templates** — Computer Modern-style typography, precise margins, print CSS — rendered to PDF via the browser's Chromium print engine (`react-to-print` / `window.print()` with `@media print` styles).
* The resume content model stays structured and engine-agnostic, so swapping in real LaTeX later requires no data migration.

### 7.3 Design System
* Dark-first, monochrome palette with one muted accent colour
* Professional, minimal, engineering-centric: precise grids, responsive layouts

### 7.4 Phase 1 Directory Structure (build exactly this)
```
careercommand-hub/
├── app/
│   ├── layout.tsx           # Root shell: sidebar nav, dark mode, fonts
│   ├── page.tsx             # Dashboard home (module launcher)
│   ├── workspace/page.tsx   # Module 1: split-screen editor ⇄ PDF preview shell
│   ├── tracker/page.tsx     # Module 2: CRM (placeholder in P1)
│   ├── interview/page.tsx   # Module 3: Sandbox (placeholder in P1)
│   └── globals.css          # Tailwind + design tokens
├── components/
│   ├── layout/              # Sidebar, TopBar, SplitPane (resizable)
│   └── ui/                  # Button, Card, Badge primitives
├── lib/
│   ├── types.ts             # Application, Resume, InterviewEntry types (defined P1, wired P2)
│   └── db.ts                # Dexie schema (stubbed P1, wired P2)
└── config: next.config.ts, tailwind.config.ts, tsconfig.json
```

### 7.5 Phase 1 Scope (shell only)
Routing, sidebar navigation, resizable split-pane on `/workspace`, dark theme, responsive grid. **No data logic, no PDF engine, no CRM logic yet.** Placeholders for Modules 2 and 3.

### 7.6 Module Revisions (2026-07-04 — user-directed, supersedes §3 where they conflict)
* **Module 2 (Tracker):** NOT a Kanban board. It is a **spreadsheet-style grid** (Excel-like: inline-editable cells, row numbers, gridlines, sortable columns, search) with an **interactive dashboard strip** above it (clickable status stat-cards that filter the grid, status distribution bar, track filter).
* **Module 3 (Interview):** *(STAR part superseded by §7.17 — every question now has four STAR fields.)* NO flashcards, NO structured STAR/CAR answer canvas. It is a **categorised question-dropdown bank**: questions grouped by Behavioral/Technical/Situational, each an expandable dropdown revealing a free-form answer textarea that auto-saves. `InterviewEntry` = question + category + answer only.
* Both modules are live on Dexie via the repository layer (`applicationRepo` / `questionRepo` in `lib/db.ts`, `useLiveQuery` in pages). Phase 2 is effectively done.
* UI direction: denser, more interactive, more visual depth (status colours, hover lifts, animated transitions) — while keeping the dark monochrome + muted accent system.

### 7.7 Phase 3 status (2026-07-04 — done)
* **Module 1 is live.** Structured, engine-agnostic content model in `lib/resume.ts` (JSON in `ResumeVersion.content`); shared `ResumeEditor` feeds two print-ready templates in `components/workspace/ResumePreview.tsx` (LaTeX-faithful serif + visual retail) with live preview and 700ms-debounced auto-save via `resumeRepo`.
* **Cover letter generator** (`components/workspace/CoverLetterPanel.tsx` + `generateCoverLetter`): metadata form → synthesized letter in technical or retail tone, editable body, persisted via `coverLetterRepo`.
* **PDF export** per §7.2: `window.print()` prints only `#print-area` pinned to A4 (print CSS in `globals.css`). MVP assumes single-page documents (`#print-area` is position-fixed in print).
* **Site-wide motion**: `app/template.tsx` animates every route change; interview dropdowns animate via grid-rows 0fr→1fr; `prefers-reduced-motion` respected globally.
* Remaining for Phase 4: portfolio module, resume version history, real LaTeX (stretch).

### 7.8 Real LaTeX interop (2026-07-04)
* **In-browser WASM LaTeX is confirmed dead-ended**: SwiftLaTeX's on-demand package CDN (texlive2.swiftlatex.com) is offline, so its WASM engines cannot resolve packages at compile time. Do not retry without verifying the CDN or self-hosting a TeX tree.
* **Claude Prism (github.com/delibae/claude-prism) is a Tauri desktop app** with embedded Tectonic — it cannot be embedded in the website. The user has it installed.
* Chosen bridge per §7.2's engine-agnostic promise: `lib/latex.ts` serialises the structured content model to compile-ready .tex (resume + cover letter, proper character escaping). Workspace Engine A has a Fields ⇄ .tex source toggle and a "↓ .tex" download; compile externally in Claude Prism / Overleaf / local TeX.

### 7.9a CV 1:1 pass (2026-07-05)
* CVTemplate now matches the compiled resume_cv.pdf exactly: Roboto (header) + Source Sans 3 (body) fonts; section titles with FIRST 3 LETTERS in awesome-red + rule; semibold justified intro/bullets with "·" markers; education bullets are "→" + gray small-caps; heading-only items render as \cvsubsection headers; honors/clubs date column right-aligned (club dates are the PDF's literal "[1]"–"[5]" placeholders); locations/skill-lists in font-light red.
* Content is verbatim to the PDF **including the user's typos** ("Challange", "Uncrewed Ariel", "EG&E") — do not fix them. The PDF contains the Nova Systems project once (the duplicate exists only in the newer Projects.tex).
* Not reproduced: per-page footer ("Hamdan Zahid · CV" + page number) — not possible in the continuous flow preview.

### 7.9 CV tab (2026-07-04 — user-requested)
* Fourth workspace tab **"CV · Extended"** (after Cover Letter): a 2–3 page formal CV. Same `ResumeContent` model stored as `ResumeEngine: "cv"` in `resumeVersions`; own `CVTemplate` in `ResumePreview.tsx` (left name / right contact-block header, break-inside-avoid sections); gets the Fields ⇄ .tex toggle and .tex download like Engine A.
* Print CSS changed from `position: fixed` to `position: absolute` on `#print-area` so multi-page documents paginate — do not revert to fixed.

### 7.10 Real documents imported — fidelity is mandatory (2026-07-04)
* **CV tab** renders the user's real CV, faithful to his awesome-cv.cls layout (see §7.9). **Engine B (visual)** renders his real retail resume, imported verbatim from Hamdan_Zahid_resume.pdf: DM Sans (+ Public Sans contact row) via next/font/google, #D7E0E7 section bands, title—line—date connector rows in Work Experience, spread rows for Key Skills/Languages.
* RetailTemplate shape rules: items with no bullets and no dates render as a spread row; /experience/i sections get the connector line.
* **Engine A (latex)** renders his real technical resume, imported verbatim from "HZ Resume (Final).pdf" (Jake's-resume style): Computer Modern via vendored CMU Serif woffs in `app/fonts/cm` (next/font/local), small-caps name, FontAwesome-style icon contact row, ruled title-case sections, two-row \resumeSubheading entries (bold org/dates, italic role/location via the " · " sub split), single-row /project/i headings with "| italic tools", bold-category skill lines (no bullets + no dates). Dash conventions differ by section in his PDF (en dash vs hyphen) — preserved.
* Do NOT restyle or editorially "fix" the user's document content — reproduce exactly as sent (typos included) and disclose any deviation.
* **Cover Letter tab** holds his real LaTeX letter (Hamdan_Cover_Letter_Stantec.pdf), verbatim, rendered in the vendored CM fonts: centred name/contact/location letterhead, greeting-left/date-right row, justified paragraphs, closing + signature. He reuses it as a per-application template, so letterhead, greeting, date (blank = today), closing and body are all editable fields; the generator is an optional body-only helper. Shared document fonts live in `components/workspace/fonts.ts`; `coverLetterToLatex` mirrors this layout.

### 7.12 Module 1 is now a Document Vault (2026-09-14 — user-directed, supersedes §7.7/§7.9/§7.11 where they conflict)
* **Not an editor.** `/workspace` is a **vault**: three document cards (what's stored, its caption, the date it was last updated) above a preview of whichever is open. Every editing surface is gone — `ResumeEditor.tsx` and `LatexSourceView.tsx` deleted, `CoverLetterForm` left dormant in `CoverLetterPanel.tsx`, SplitPane no longer used here. Titled **Document Vault** in the TopBar, **Vault** in the sidebar and on the dashboard tile.
* **Three engines** (Engine A/B/C): `visual` = "Hamdan Zahid — Resume", `cover` = "Hamdan Zahid — Cover Letter", `cv` = "Technical Resume". **Engine A (the old `latex` Jake's-style resume) was removed entirely** — `TechnicalTemplate` and `DEFAULT_TECHNICAL` deleted, `ResumeEngine` narrowed to `"visual" | "cv"`. Its stored row is deliberately left in place (no content destroyed). Contact icons stayed: `CVTemplate` shares them.
* **PDF/Word import supersedes §7.11's "PDF import is intentionally NOT supported".** That ban was about *parsing* a PDF into the editable content model, which is lossy. The vault doesn't parse — it **stores the file as a Blob** (`ResumeVersion.file/fileName/fileType`, same on `CoverLetter`) and hands it back untouched. Accepted: `.pdf`, `.doc`, `.docx`, capped at 8 MB so the single synced row stays sane. A stored file *replaces* the built-in template: PDFs preview in an iframe, Word shows a file card (browsers can't render .docx). "Remove file" reverts to the template. `.tex`/`.json` import and export are gone; `lib/importers.ts` deleted.
* **Exports are PDF and Word only.** PDF hands back a stored PDF, else prints the template. Word hands back a stored .doc/.docx, else converts the rendered HTML via `downloadWordFromHtml` (Word-flavoured `.doc` — close, not pixel-perfect; no .docx builder dependency). Filenames follow the vault title.
* **Title and caption are editable in place** and persist (`ResumeVersion.name`/`.blurb`, `CoverLetter.title`/`.blurb`) so a document can be made company-specific ("Cover Letter — Stantec"). Repo-generated names (`Resume`, `Retail Resume`, `Extended CV`, …) are treated as *unnamed* so they can't mask the real label. Dates render as "14 Sep 2026" via a hand-built month table — every en-* locale except en-US now abbreviates September to "Sept".

### 7.11 Document upload / import (2026-07-05 — SUPERSEDED by §7.12)
* Each workspace tab has an **↑ Import** control + **↓ .json** backup export in the left sub-toolbar (`components/workspace/DocumentUpload.tsx`, parsers in `lib/importers.ts`, `downloadJson` in `lib/latex.ts`).
* **PDF import is intentionally NOT supported** — in-browser PDF structure extraction is too lossy for real docs; the careful PDF→content imports were done by hand. Accepted: `.tex` (best-effort parse of awesome-cv `\cventry/\cvhonor/\cvskill/\cvsubsection` and Jake's `\resumeSubheading/\resumeProjectHeading/\resumeItem`), `.json` (exact round-trip of the app's own backups), and `.txt/.md` (cover body only).
* `.tex` resume import MERGES onto the current doc (keeps header if the .tex lacks `\name` etc., replaces sections); `.json` is a full replace. Import always shows a parse report + Replace/Cancel confirm before overwriting. Multi-file `\input{}` resumes (his real resume_cv.tex) can't be parsed — the parser reports "flatten the .tex" rather than silently failing.

### 7.13 Sync safety model (2026-09-14 — P0 data reliability)

The cloud model is *one `user_data` row holding the whole dataset*, so **every push is a full overwrite**. That makes "which device is allowed to define the truth?" the only question that matters. Three guards in `lib/sync.ts` answer it; do not remove them without replacing the protection:

1. **Nothing is pushed until a pull has succeeded.** `reconcileOnLogin` sets an internal `reconciled` flag; `pushCloud` refuses while it is false and reports `state: "blocked"`. Previously `AuthGate` caught a failed initial sync, logged it, and started auto-sync anyway — so a device that couldn't reach the cloud looked like an empty account, and the next write replaced the real cloud copy with that emptiness.
2. **A device holding another account's records is cleared before reconciling.** `meta.lastUserId` (Dexie v8, device-local, never synced or backed up) is compared on login. Without this, signing in as a second user whose cloud row was empty pushed the *first* user's records into their account.
3. **A push that would empty a non-empty cloud copy is refused** (`lastKnownCloudCount`), which catches local storage being evicted mid-session.

Two supporting fixes belong to the same defect:

* `cloudIsEmpty` counted **keys of the table map** (always 8, even when every table was empty), so the "seed the cloud from this device" branch was dead and an empty snapshot always won. It now counts actual rows.
* `reconcileOnLogin` ignored `restoreBackup`'s `{ok:false}` return — a failed load reported itself as a successful sync. It now throws.

**The seeding half of the bug lived in `/workspace`.** Debounced auto-saves on `retail`/`cv`/cover state fired on every page visit, and since §7.12 removed content editing those values only ever change once (in the load effect, which falls back to `DEFAULT_*`). So merely opening the Vault on an empty device wrote three documents into storage as if authored — the exact "3 documents, 0 records" signature in the 14 Sep audit. Those effects are gone; renames, captions and file imports persist explicitly. **Do not reintroduce an auto-save of state that the user cannot edit.**

Restore is now validated before it is destructive: `inspectBackup` (in `lib/backup.ts`) checks shape, rejects a `version` newer than `BACKUP_VERSION`, and counts records **from the payload rather than the file's own `counts` header** (a truncated file can overstate it). The confirm dialog shows before/after counts and downloads a recovery copy first. `meta` is excluded from `CONTENT_TABLES`, so bookkeeping never travels in a backup or triggers a sync push.

Sync status is now reported truthfully (`SyncInfo`: idle/syncing/synced/offline/error/blocked + `lastSyncedAt`), in words as well as colour. "Synced to cloud" must never be shown merely because a session exists.

### 7.14 Module 05 = Examples, and the connections between modules (2026-09-14 — P2)

Nav is now: 00 Dashboard, 01 Vault, 02 Companies, 03 Tracker, 04 Interview, **05 Examples**, 06 Certifications, 07 Skills, 08 Courses, 09 Portfolio (still unbuilt).

**Examples** (`/examples`, Dexie v9 `achievements`) is the reusable-evidence bank: a project or work situation written up once and reused across applications. STAR fields are deliberately optional — most people have stories they can't split into four neat parts, and demanding the structure invites invented detail. There is **deliberately no "write this for me" button**: this is a record of the user's own experience, and a fabricated metric in an interview answer is worse than no metric.

**The dashboard leads with what's due**, not with module tiles. `lib/actions.ts` derives the list from applications (deadline / interview / follow-up) and courses (target date); the Vault dropped from `col-span-4 row-span-2` to `col-span-2 row-span-2`; "local-first · all systems go" is gone (decorative, and untrue since sync landed). Applications that are closed out (offer, rejected) stop generating follow-up actions.

**Date handling is local-time, deliberately.** `parseLocalDate` parses `"2026-09-20"` as LOCAL midnight — `new Date("2026-09-20")` gives UTC midnight, which marks a deadline overdue a day early for anyone west of Greenwich. Don't "simplify" it back.

**GOTCHA — two different mount gates in `app/page.tsx`.** `useMounted()` is rAF-based and exists so width transitions animate from 0; browsers **do not run rAF in a hidden tab**, so a dashboard opened in a background tab leaves it `false` forever. That's fine for decoration and wrong for content — anything the user must read uses `useHydrated()` (effect-based, always runs). The action list was invisible on background-tab loads until this was split.

**Applications carry history now** (Dexie v9, all optional fields so old rows are untouched): deadline / interviewDate / followUpDate / nextAction, a job-description snapshot with `jobUrl` + `jobCapturedAt` (listings get taken down), `statusHistory` (append-only, backfilled from `createdAt` for rows predating it), and `submittedResume` / `submittedCover`. **Submitted documents are COPIES, not references** (`snapshotVaultDocument` in `lib/db.ts`) — the vault master keeps changing and the application record has to keep saying what was actually sent. Verified: rewriting the vault document leaves the attached snapshot untouched.

**One bad row must not kill a module.** `trackMeta()` / `statusMeta()` in the tracker fall back to a neutral "Unknown" style instead of indexing a `Record` and throwing. An empty `track` (from a restored/hand-edited backup) used to white-screen the whole Tracker with "cannot read properties of undefined".

**Research provenance** (P2-03): the edge function now returns the pages it actually retrieved, collected from `web_search_tool_result` blocks — **not from anything the model writes**, so it can't be a fabricated citation list. An empty `sources` array is meaningful and the UI says the dossier is unsourced. Fields the AI filled are tracked in `Company.aiFilled` and badged "AI suggestion — check it"; the badge clears when the user edits the field. "Why I'm interested" carries an explicit warning that it's a guess at a motivation, not the user's. **This needs `supabase functions deploy research-company` to take effect** — the client tolerates its absence.

**Course → skills → credential** (P2-05): `Course.skillIds` links the learning queue to the skills pipeline; `Certification.fromCourseId` marks entries logged from a completed course so they aren't presented as independently verified credentials; and the "in vault ✓" state checks the certification still **exists** rather than trusting a possibly-dangling `certId`.

### 7.15 Mobile validation (2026-09-14 — P3-02, measured not assumed)

Measured at 375×812 across all nine routes: **zero horizontal page overflow** — the tracker's grid scrolls inside its own container, which is correct. Touch targets were the real problem and are fixed: sidebar nav links were under the 44px minimum (now 44), as were the tracker search, "+ New application" and the detail panel's Attach buttons.

**The detail panel needed pinning.** It renders in a `<td>` inside the horizontally scrolling table, so it inherited the table's full width and you had to scroll sideways to reach your own form fields. It is now `sticky left-0` with a viewport-relative width on small screens; the grid above it still scrolls normally.

Remaining sub-44px targets are inline links inside sentences ("Open prep →"), which WCAG 2.5.8 exempts, and the 30px table sort headers — left alone deliberately, since shrinking row density is the point of a spreadsheet view.

Not done, and still genuinely open: P3-01 (student/graduate beta) needs real users, and P3-03 (opt-in public portfolio) is unbuilt — the sidebar's 09 Portfolio entry is still a placeholder.

### 7.16 AI research cost controls (2026-09-14 — P0-04)

Research costs money per call, so the ceiling is enforced **in Postgres, not in the client and not in the edge function's own code**: `consume_research_quota()` in `supabase/schema.sql` is SECURITY DEFINER with the limit (25/day) declared as a `constant` inside the function body. It deliberately takes **no arguments** — an earlier draft passed `daily_limit` in, which a user could simply override by calling the RPC directly. `research_usage` is RLS'd to read-only for its owner; the function is the only writer.

The claim is atomic (conditional upsert), so two simultaneous requests can't both slip through the last slot, and a user already at the ceiling isn't counted again — the number they're shown stays true.

The edge function claims quota **before** doing any paid work, and fails closed if the counter isn't reachable: an unmetered endpoint is worse than an unavailable one. Provider calls share one 60s `AbortSignal.timeout` across the whole exchange (pause_turn continuations included), and a timeout returns 504 with a message that says the user's typing is safe.

**GOTCHA:** `supabase.functions.invoke` collapses every non-2xx into the same generic "Edge Function returned a non-2xx status code", which would hide the allowance message entirely. `lib/research.ts` reads the real explanation out of `error.context` (the raw `Response`) before falling back.

**Setup (one-time, needs the project owner):**
1. Paste `supabase/schema.sql` into the Supabase SQL editor and run it — it is idempotent and safe to re-run.
2. `npx supabase login`
3. `npx supabase functions deploy research-company --project-ref qfeoidxzaqesyysskscq`

Until step 3 runs, the deployed function is the old one: no quota, and no source citations.

### 7.17 Vault shelf + Quick Look, STAR interview fields, keep-alive (2026-11-21 — user-directed, from the "Implementation guide" PDF; supersedes §7.6's Module 3 line and §7.12's preview pane)

**Vault (`app/workspace/page.tsx`, `components/workspace/ShelfCard.tsx`, `QuickLook.tsx`, `lib/pdf.ts`).** The shelf is the whole page: each slot is a card with a cover (the real first page, slightly tilted, on a track-coloured backing — green engineering, sand retail/hospitality, slate blue cover letter, neutral empty; the track is always written out too). Cover + title open **Quick Look**; **Download original** is a separate button that returns the stored Blob with its own filename, byte-for-byte. Rename / caption / Replace / Remove live under **File info**; **Import file** at the top asks which slot. The old in-page preview (and its iframe) is gone.

* **Quick Look renders with PDF.js** (`pdfjs-dist` 4.10.38, legacy build, lazy-imported client-side). The worker is vendored at `public/pdfjs/pdf.worker-4.10.38.min.mjs` — **bump that file with the package**. One parsed doc + thumbnail per Blob (WeakMaps in `lib/pdf.ts`), so a replaced file can't show stale pages; `releasePdf` frees the old one.
* Fit page = min(width-fit, height-fit) of the space under the header, rendered at devicePixelRatio, re-fitted by ResizeObserver; overtaken renders are cancelled. Read text = `getTextContent` grouped into paragraphs; an empty page is reported as a scan with Fit page / Download original. Word files can't be previewed and say so.
* Reader state is `?doc=<slot>` via native `history.pushState` (Next integrates it), so browser Back closes it in one step. Escape / Back to Vault restore the shelf scroll position and focus the card that opened it.
* Built-in templates open in Quick Look via **Use template** with the existing print-to-PDF / Word exports (`#print-area` now lives inside the reader).
* **"Last used for …"** shows only when the Tracker recorded the slot: `SubmittedDocument.kind` is set by `snapshotVaultDocument` from now on. Older snapshots have no kind and claim nothing — a preview or download is never treated as "used".
* Not built: more than three slots ("additional uploads"). It needs a new table, a sync/backup version bump and a migration — a deliberate follow-up, not a tweak.

**Interview (`app/interview/page.tsx`, `lib/interview.ts`).** Every question has optional `situation/task/action/result` strings on the same row (no Dexie version bump — unindexed). The pre-STAR `answer` is **never written by the editor**; it shows read-only as "Original answer". Prompts come from `promptKey` (set on newly loaded starters) or, for older rows, by matching the question text **at read time** — opening the page writes nothing (see §7.13). Each field autosaves on its own (600 ms debounce, flush on blur/unmount, sequence-guarded so a late ack can't mark an older value "Saved"; failure keeps the text and offers Retry). `isDrafted()` (original prose OR ≥1 STAR field) is the one count used by the Dashboard and Tracker. Desktop is list-left / editor-right; below `lg` the editor opens under the tapped question.

**Keep-alive.** `app/api/keep-alive/route.ts` + `vercel.json` cron (daily 09:00 UTC) run one `user_data` query with the public key so the free Supabase project never pauses (it did in Nov 2026 and took sign-in down). Optional `CRON_SECRET` env var locks the route to Vercel Cron.

### 7.18 Certifications = Framed gallery (2026-11-21 — owner's choice over Wallet / Timeline)

* Credentials **with proof** are framed: the artwork (image, or page one of a PDF via `lib/pdf.ts`) fitted whole on a dark mat with a thin paper frame; type · expiry / title / issuer / "Issued …" or "Undated" always in the same positions beneath. The artwork is the "view proof" button and opens **Quick Look** (now also takes `{ kind: "image" }`), via `?cert=<id>` so Back / Escape return focus to the same credential. The old iframe viewer modal is gone.
* Credentials **without proof** are compact rows under "Awaiting proof": initials, title, issuer · date-or-Undated · type, **Attach proof**, Edit, Delete.
* New optional fields `credentialType` (certificate / licence / membership / course) and `expiresDate` (ISO, parsed with `parseLocalDate`). Rows without a type read as "course" when `fromCourseId` is set, else "certificate" — nothing is backfilled. Expiry shows on any type, amber within 60 days, red once past.
* Course ↔ certificate linkage (`fromCourseId` / `Course.certId`) is untouched. Delete now confirms, since it drops the attached file too.

### 7.19 Certifications = uniform credential cards (2026-11-21 — owner-directed, supersedes §7.18's framed gallery)

The framed gallery looked uneven because every certificate is a different shape, so certificates are no longer shown on the page at all — only in Quick Look.

* **Every credential is the same card** (`CredentialCard`), LinkedIn-style: type badge (+ "No proof yet") top-left, **issuer tile** top-right, then a two-line title slot, issuer, "Issued Jun 2026" (+ expiry), and a footer pinned to the bottom: **Show credential** (or **Attach proof**), **Verify ↗** when a URL is set (http/https only), then Download / Edit / Delete on their own row so every card matches. The "Awaiting proof" list is gone — fileless records are the same card.
* **The issuer tile is the preview button** (beside the whole details block — badge, title, issuer, date — at a fixed 96 px, the height of a one-line card, centred vertically: stretching it made a two-line card's logo visibly bigger than its neighbours, which the owner didn't want; a long title wraps to at most two lines — 2026-11-22; on phones (below `sm`) it is a fixed 64 px square at the top instead, because stretching beside a narrow text column made it huge and cut titles short): the logo fills the tile edge to edge (`object-cover`, owner's call 2026-11-22 — matches Courses; a wide wordmark is cropped at the sides), or a monogram on a colour picked stably from the issuer name. Hover/focus shows an eye (preview) or paperclip (attach). Clicking it opens Quick Look (`?cert=<id>`); without proof it opens the file picker.
* **`Certification.issuerLogo`** (optional Blob) is downscaled to ≤160 px PNG on upload (`shrinkLogo` in `lib/credentials.ts`) because every Blob rides in the single synced `user_data` row. Logos are **shared by issuer at display time** (`issuerKey` ignores case, spaces, punctuation, "&"/"and"), and a `Course.logo` from the same provider counts too — nothing is copied between rows.
* **Issue dates stay free text as typed**; `parseIssued` reads `YYYY-MM-DD`, `DD-MM-YYYY` (day-first, Australian), `YYYY-MM` and `YYYY` from local parts, for display at LinkedIn granularity and for sorting newest-first (unreadable/undated last). The old string sort put "21-06-2026" below "2025-11-12".

### 7.20 Landing / sign-in screen, rewritten short (2026-11-21 — owner-directed)

`components/auth/LoginScreen.tsx` went from ~170 words to ~30: lockup, "Your whole job hunt, *one place.*" (the only Mint text), one line, three Pine-tile pillars (Track / Store / Prep), and the sign-in card ("Create an account" inside it, "Forgot?" beside the password label). The feature cards and the fictional sample table are gone. **The data-handling note stays** — collapsed under "How your data is used" — because it is the one place the Anthropic API disclosure lives; don't delete it. Backdrop uses only brand colours: the dashboard dot grid and a Pine wash (no glow, per brand §06). The large background Mark was tried and removed at the owner's request. On desktop the two columns share a top edge (logo level with the card) and are centred as one block. Auth logic is unchanged.

### 7.21 Companies = at-a-glance dossier (2026-11-21 — owner-directed; the old page read like an essay)

* **Layout** (`CompanyDetail` in `app/companies/page.tsx`): monogram + name + one-line tagline (click it for the full Overview and Industries) → Priority / Track → one compact research bar → four **glance tiles** (Known for, Drop this in, Your angle, Open now) → talking points as numbered lines with Copy all → Sources → applications → delete. A tile opens in place, full width, to its **short version and the full write-up — both editable**. "Full write-up" opens everything at once. Nothing from the old page was removed; the long fields are all still there, one click in.
* **Short fields are companions, never replacements**: `tagline`, `knownFor[]`, `hook`, `angleShort`, `roleShort` (unindexed, optional). A tile with no short version shows the first sentence of its long field (`excerpt`). Talking points stay one string and are split into lines for display only.
* **Research** returns the long fields as before plus the short ones in the same lookup, and the short fields must restate the long ones — no new facts (prompt rule). Still fill-only-empty, still marks `aiFilled`. **Shorten** (`mode: "shorten"` on the same edge function, no web search, ~600 tokens) condenses what's already written for companies researched before this; it only fills empty short fields, uses one lookup from the daily quota, and an old deployed function that ignores the mode is detected and reported rather than read as "nothing to fill".
* **"Add to tracker"** on the Open now tile logs a draft application with `roleShort` as the role; once one exists the tile shows its status instead.
* Below `lg` the page is single-pane (list, then dossier with "All companies" back) — at 768–1023 px the two-pane layout squeezed the dossier to a sliver. Priority/Track chips wrap.
* **Nothing selected (desktop) = Shortlist overview** (`ShortlistOverview`, 2026-11-22 — the empty "Pick a company" pane looked blank): counts (companies, researched, applied to, dream or target), up to five **Next steps** (upcoming interview → "Prepare"; dream/target with no application → "Apply"; no tagline/overview → "Research"), and a **priority board** (Dream / Target / Backup / Watching) of mini cards with monogram, tagline or industries, and latest application status. All derived; viewing writes nothing. Applications match companies by name, as in the list. The dossier's back button now also shows on desktop ("Shortlist overview") and clears the selection.
* **The edge function must be redeployed for the short fields and Shorten** (see DEPLOY.md). Until it is, research works as before and the tiles use excerpts.

### 7.22 Vault: instant open, shelf fills the screen (2026-11-22)

* **Owner check is local**: `useIsOwner` uses `getSession()` (stored session, no network) instead of `getUser()` (an auth-server round trip on every mount that held the Vault blank for seconds), and caches the answer module-wide. It's a display preference — which built-in templates to show — not access control.
* **Cover thumbnails are keyed by file signature** (size, type, name, lastModified), not Blob identity: every IndexedDB read returns a fresh Blob, so the old WeakMap missed on every visit. `peekThumbnail` lets a revisit paint covers on the first frame. Finished covers (JPEG data URLs) are also kept per slot in the device-local `meta` table as `pdfthumb:<slot>` — never synced or backed up — so a reload is fast too; they're cleared when a different account signs in on the device.
* **`warmVaultCovers`** (`lib/vaultWarmup.ts`, called once from `Sidebar` on idle) loads PDF.js and prepares every stored PDF's cover before the Vault is opened. Its slot ids and width (300) must match `ShelfCard`'s or the cache keys differ.
* **Desktop shelf fills the viewport**: the page is a column, the grid takes the remaining height, cards are full height, and the cover is the flexible part (`lg:flex-1 lg:[contain:size]` — the size containment stops the full-size template preview inside it from inflating the row) with the paper sized by height. Opening File info shrinks that card's cover instead of stretching the row. Phones keep the compact rows.

### 7.23 Courses: alignment and formatting pass (2026-11-22 — owner chose to keep the layout)

* Date and action columns are fixed width (`w-36` each) so every row's date lines up; actions are always visible (hover-only hid them on touch screens).
* `DateCell` shows "21 Jun 2026" / "set date" via `parseLocalDate` + `formatDate` and opens the native picker with `showPicker()`; the `<input type="date">` stays in the DOM but hidden. Completed courses sort by `completedDate`, newest first.
* Days are zero-padded ("08 Dec 2025") so every date in the mono column is the same length. Actions column is `w-40` and "log in vault →" never wraps.
* Course icons: own logo → issuer logo shared with Certifications (`issuerKey`) → favicon → two-letter monogram on `monogramColour`. Logos and favicons fill the tile edge to edge (`object-cover`, no paper padding — owner's call; wide wordmarks get cropped at the sides). Uploads go through `shrinkLogo`. Delete confirms when notes, link, logo or skill links would be lost.
* Phones: the title takes the first line; date and actions wrap below.
* Three redesigns were mocked (focus card, lanes, timeline) and declined for now — A and B would need a new per-course progress field.

### 7.24 Examples = story board (2026-11-22 — owner-directed: keep the original boxes, lose the side gutters) — SUPERSEDED by §7.37

* `app/examples/page.tsx` is full width (`max-w-[1600px]`, was `max-w-4xl`) with three stat tiles beside the heading (examples / fully detailed / skills). Add bar and tag filter unchanged.
* `lg` and up: list left (4fr) / selected story right (8fr, sticky), like Interview. Each row shows a four-segment STAR bar + "n/4 detailed"; the first visible example is selected by default. Below `lg` it is the original accordion.
* The editor keeps the original 2×2 STAR boxes, Skill tags, Evidence and Delete. New: a header with word count and spoken length (~150 wpm), and **Read it back** — the written parts joined into one paragraph, with what's missing, a warning past ~300 words (two minutes), and Copy. Nothing is generated; it only joins the user's own text.
* STAR text is held locally so Read it back updates live; each box still saves on blur, and unsaved text is flushed on unmount. No schema change.

### 7.25 Dashboard tweaks (2026-11-22 — owner kept the original layout; small fixes only)

* Tile numbers match the sidebar (04 Interview … 09 Portfolio) and a **05 · Examples** tile (stories written / fully detailed) sits between Interview and Certifications. Portfolio is an ordinary faded tile closing the last row instead of a full-width strip, so the grid has no holes at 3 columns or 2.
* The Applications bar has a caption ("17 open · 1 offer · 28 rejected"; open = draft + applied + interview). "Interviews" is now "Interviews scheduled" — it counts the current interview status only, which read as a mistake beside "1 offer".
* **"What needs doing" is hidden when nothing is due in the next two weeks** (owner asked to remove the empty box). It reappears as soon as a dated deadline / interview / follow-up / course target falls inside the window; an account with no applications still gets the "Add an application" nudge. Only dated items are ever listed.
* Page width `max-w-6xl` (was `5xl`). Clock and the rest are unchanged.
* **The Vault tile shows the real documents** (`components/dashboard/VaultCovers.tsx`): three fanned papers (Technical Résumé, Résumé, Cover Letter) showing page one of each stored PDF, via `pdfThumbnail(blob, 300, slot)` — same slot ids and width as ShelfCard / `warmVaultCovers`, so they're cache hits. A slot with no PDF (empty, built-in template, Word file) keeps the drawn placeholder paper.

### 7.29 Light theme (2026-11-22 — owner-requested, dark stays the default)

* `:root[data-theme="light"]` in `app/globals.css` redefines the colour tokens (surfaces, ink, accent, status, Vault cover backings) and sets `color-scheme: light`. Every utility reads those variables, so components need no theme branches — **keep new colours on tokens**, not hex, or they will not follow the theme. Brand constants (`mint`, `sage`, `pine`, `carbon`, `mist`) are deliberately not overridden: the Pine logo tile and the dark initials tiles stay as they are in both themes.
* Mint is unreadable as text on white, so in light the accent is a Pine-family green (`#1c7d5b`, strong `#125e44`, dim `#dcf1e8`). Contrast figures are in the CSS comment; keep text tokens at 4.5 : 1 or better on both `--color-surface` and `--color-bg`.
* `components/layout/ThemeToggle.tsx` (sidebar footer, under Data & backup) flips `data-theme` and saves `cc-theme` in **localStorage** — a per-device display preference, not synced or backed up. `THEME_BOOT` in `app/layout.tsx` applies it before first paint (no dark flash); `<html>` has `suppressHydrationWarning` for that attribute. The sign-in screen has the same switch as a pill (`variant="pill"`) in its top-right corner, absolutely positioned so it scrolls away on phones; its corner wash is `--login-wash` (Pine on dark, a faint accent tint on light).

### 7.28 Launch-readiness fixes found in the phone screenshots (2026-11-22)

* **Greeting**: the dashboard was hard-coded to "Welcome, Hamdan Zahid." for every account. `useDisplayName()` (`lib/owner.ts`) returns `OWNER_NAME` on the owner's account (and in local-only mode), else `user_metadata.full_name`/`name` if an auth provider set one, else `null` → "Welcome back." Never guess a name from an email. It's held invisible for the instant the local session is read so the owner's greeting doesn't flicker.
* **Date-only interviews** read "Tuesday, 12:00 AM": `describeWhen` tested the ISO string for "hh:mm", which every ISO string has. It now shows a time only when the local time isn't midnight.
* **Tracker on phones** (below `md`): the 880px spreadsheet is replaced by `PhoneCard`s — company, role, status pill, and one date (interview → deadline → follow-up → applied, "Tue 24 Nov" built by hand). Tapping opens company/role/status/track/notes plus the same `ApplicationDetail` panel; delete confirms on touch. A new application opens its card. The track filter scrolls inside its own control, and the page scrolls normally (`md:h-full`) instead of sideways. Desktop is unchanged.

### 7.27 Sidebar: arrow-key tabs and a sliding highlight (2026-11-22)

* `components/layout/Sidebar.tsx`: while focus is in the nav (clicking a tab puts it there — the click handler focuses the link because Safari doesn't), ↑/↓ and Home/End move between tabs. The highlight and focus move at once; the route follows after 160 ms without another press (`ARROW_SETTLE_MS`), so holding ↓ glides down the list and opens only the tab you stop on. Arrow keys anywhere else still scroll pages as normal — don't make this a global listener.
* The active background is one absolutely positioned indicator moved with `transform` (300 ms ease-out), measured from the links (ResizeObserver for the md icon rail), and only animated after its first placement. `aria-current="page"` stays on the real route; the arrow-key pick (`pending`) is tied to the path it was made on, so it lapses on its own once the route changes.

### 7.26 Shared page backdrop (2026-11-22)

The dashboard's dot grid + faint Mint glow is now `components/layout/PageBackdrop.tsx`, rendered once in the layout's `<main>` (which is `relative`), so every page has it behind its content. It is not in `template.tsx`, so it stays still while pages animate in; the template's wrapper is `relative` to sit above it. It covers the first screen and scrolls away. **Each section has its own layout** (`LAYOUTS` in the component, keyed by first path segment): a Mint glow (14–15%) plus one quieter brand tone (Sage, info slate or retail sand, 8–12%) in different positions, with the dot grid's fade centred on the Mint glow. Both glows wander slowly (`glow-drift-a/b` keyframes in globals.css, transform-only, 22 s / 29 s) and glide to the next page's layout over 1.4 s — this works because the backdrop persists in the layout. Reduced motion stops both via the global rule. Place second glows where the page has open space; a solid panel hides them. Keep it about this faint — brand §06 rules out glows that compete with content; panels on solid surfaces hide it, which is intended.

### 7.30 Add to calendar (2026-11-22)

* `lib/calendar.ts` turns `collectActions` output into calendar entries: `upcoming()` keeps today-and-later (an interview whose time has passed drops out), `buildIcs()` writes one RFC 5545 file, `googleCalendarUrl()` pre-fills Google's new-event form. A timed interview is a 1-hour event in UTC; everything else is an all-day entry. Reminders: interviews a day and an hour before (9 am the day before if date-only), deadlines 9 am the day before, follow-ups and course targets 9 am on the day. UIDs are `<action id>@careercommand`, so re-importing updates rather than duplicates in calendars that honour UIDs.
* UI (`components/calendar/AddToCalendar.tsx`): **Add to calendar** in the dashboard's What needs doing header (every upcoming date, not only the fortnight), **Calendar** beside + New application on the Tracker, and an Add to calendar box in each application's What's next panel (a Google ↗ link per date plus one file for all of them).
* **Privacy**: the .ics is built in the browser and downloaded — nothing is uploaded and there's no calendar connection or feed. The Google link carries title + date only; the next-action note is deliberately left out of the URL (Google's address bar, history and logs). Keep the privacy policy in step if this changes.

### 7.31 Privacy policy, terms, and privacy hardening (2026-11-22)

* **Public pages**: `/privacy` and `/terms` (`components/legal/LegalPage.tsx` frame, `LEGAL_UPDATED`, `CONTACT_EMAIL`). `components/layout/AppShell.tsx` renders `PUBLIC_PATHS` without AuthGate or the app chrome, so they're readable before sign-up; everything else is gated exactly as before. Linked from the sign-up form ("By creating an account you agree…"), the sign-in page's data note, and the Data & backup panel footer. **Every sentence must describe what the code actually does** — if a change adds a provider, analytics, a new AI call or a new data field, update the policy and `LEGAL_UPDATED` in the same commit.
* **Sign-out clears the device** (`signOutAndForget` in `lib/sync.ts`): flush, and if everything reached the cloud (reconciled, nothing dirty, last push succeeded), stop auto-sync *then* clear the content tables and `pdfthumb:` covers, then sign out. If something isn't saved, the account row asks first ("Sign out anyway" keeps the unsaved copy on the device; guard 2 still protects the next account). Auto-sync is stopped before clearing so the clear is never pushed as a deletion.
* **Delete everything now removes the login**: after the data is deleted, `deleteAccount()` calls the `delete_my_account()` SQL function (supabase/schema.sql — SECURITY DEFINER, deletes only `auth.uid()`, cascades to `user_data` and `research_usage`; executable by `authenticated` only). **It must be run once in the Supabase SQL editor.** If the function is missing, the data is still deleted and the panel says the login couldn't be removed and to email `CONTACT_EMAIL`.
* **Headers** (`next.config.ts`, every route): `Referrer-Policy: same-origin`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, a Permissions-Policy denying camera/mic/location/payment/usb/topics, HSTS. No CSP yet — the theme boot script, PDF worker and blob previews need allowances; add one only with its own testing.
* ~~Known, not fixed: the owner's real résumé text is baked into `lib/resume.ts`~~ — fixed in §7.32.
* **Testing note**: `dev-local-only` and `dev-login-preview` share `.next`; running both at once makes the local one compile with Supabase on (it shows the sign-in screen). Run one at a time.

### 7.32 Personal templates out of the bundle (2026-11-23)

* **No personal text in the source.** `DEFAULT_RETAIL`, `DEFAULT_CV` and `DEFAULT_COVER_*` (the owner's real résumé, CV and cover letter, with email, phone and home address) are gone from `lib/resume.ts`; `EMPTY_COVER_FIELDS` replaces them. The Vault has **no built-in fallback**: a slot shows only what the account has stored, so a new account's Vault is empty because it has no rows, not because of an identity check. The four credentials behind Certifications' "Add the 4 from your CV" button went too (the button is gone).
* **They live in the owner's rows now**, via a one-time import (`lib/personalTemplates.ts`). The text was exported to `careercommand-personal-templates.json`, kept **outside the repo** (`CareerCommand/private/`) and never served. On the owner's account the Vault's **Import file ▾** menu has a "Your templates" item while any template is missing (`missingTemplates()`; it was a banner until the owner asked for it to go, 2026-11-23); importing **fills only what's missing**: a résumé row whose `content` isn't a renderable résumé, a missing cover-letter row, the letterhead fields the old code fell back on (`yourName`, `contactLine`, `locationLine`, `greeting`, `closing`), and the four credentials **only if the account has no certifications at all** (exactly what the old button did). It never overwrites content, names, captions, files or dates, runs in one transaction, and syncs like any other write. Once one device imports, the others pull it and the prompt never shows again.
* **`builtIn`** (optional, unindexed, on `ResumeVersion` and `CoverLetter`; no Dexie or backup version bump): set on rows the import *creates*, so the Vault shows no "Updated" date, matching the defaults it replaces. Every repo write (`patch`, `saveContent`, `coverLetterRepo.save`) clears it, so a rename, caption or file import dates the card as before. Rows filled in place keep their `updatedAt`.
* **Owner check is a hash.** `lib/owner.ts` keeps `OWNER_EMAIL_SHA256` instead of the address; `isOwnerEmail` is async (Web Crypto, secure contexts only, else not owner). It now gates only cosmetic things: the owner's name in the greeting and Vault labels, and the import prompt. `OWNER_NAME` and the "Hamdan Zahid — Resume / Cover Letter" labels are still in the bundle on purpose (a name, not contact details).
* **`CONTACT_EMAIL` stays server-only.** It's rendered by the server-side legal pages; the Data & backup panel's "couldn't remove your login" message now points to the privacy policy instead of importing it. Don't import it into a `"use client"` file.
* **Check**: after `next build`, `grep -rE "401.?212.?713|hamdan3809" .next/static` must find nothing. The address does appear in `.next/server` (the prerendered `/privacy` and `/terms` HTML), which is intended.
* **Not done**: the old text is still in git history (commits before this change). If the GitHub repo is public, that history is still readable there; rewriting it is a separate, owner-approved job.

### 7.33 Certifications: logos appear instantly (2026-11-23)

* The flicker on opening Certifications was: the empty state while the data loaded → coloured monogram (the object URL was made in an effect, after the first paint) → blank tile while the `<img>` decoded → logo. And every IndexedDB read returns a fresh Blob, so each visit or sync made a new URL and decoded again.
* `lib/logoCache.ts` caches issuer logos for the page's lifetime by **signature** (`issuerKey` + size + type), not Blob identity, keeps each decoded `Image` alive, and never revokes (logos are ≤160 px). `logoSrc()` returns the URL synchronously, so the first render already has it. `useLogosReady()` holds the Certifications list (data + every logo decoded, capped at 600 ms) so the cards appear complete; once shown it never hides again. `warmIssuerLogos()` runs once from the Sidebar on idle (beside `warmVaultCovers`), so even the first visit is instant.
* The Edit modal's logo preview still uses `useObjectUrl` (a fresh upload isn't cached yet). Courses doesn't use the cache yet.

### 7.34 Yearly trackers (2026-11-23 — owner: archive the 2026 applications, start fresh for 2027)

* `Application.season` (optional, unindexed — no Dexie or backup version bump) files an application under a recruiting year. Logic is in `lib/seasons.ts`. Rows without a season (everything before this) are shown together under one year — the year the newest of them was created — until the user starts the next season.
* **Tracker**: a year switcher above the stat strip ("2027 · 1", "2026 archive · 46"), or just "2026 tracker" while there's one year. **Start 2027 tracker →** (confirm first) runs `applicationRepo.fileUnstamped(year)` — one transaction stamping every season-less row, **without touching `updatedAt`** (filing isn't an edit) — and switches to the new, empty year. Archives stay complete and editable, with a banner, no calendar export, and "+ New application" adds into the year on screen. New rows always get the viewed `season`. "Load sample data" only shows for an account with no applications at all.
* **Dashboard** counts only the current season (`currentSeasonApps`): the Applications tile (labelled "· 2027" once there's more than one year), its bar, and What needs doing / Add to calendar. Onboarding and the "nothing tracked yet" nudge look at all years. **Companies, the Vault's "Last used for" and application history still see every year.**
* A season started with no applications yet is remembered on that device only (`cc-season-started` in localStorage); every device agrees once the new year has one application. The next season can be started from the current one when it's no later than next calendar year.

### 7.35 Phones: bottom tab bar + native-feel baseline (2026-12-01 — owner asked for an Apple-style mobile design)

Design skills used (installed in `CareerCommand/.claude/skills/`, outside the repo): emilkowalski `apple-design` + `mobile-native`, `mobile-app-ui-design`, `mobile-app-design`, `apple-design-system`. **Brand wins over the skills**: `apple-design-system` wants one Action Blue accent and pill CTAs — not applied; Mint stays the only accent, and nothing here changes colours or fonts.

* **Below `md` the sidebar is gone; a bottom tab bar replaces it** (`components/layout/TabBar.tsx`). The old phone rail showed only the numbers 00–09 (no icons, no labels) and took 64 of 375 px. Tabs: **Dashboard, Tracker, Vault, Interview, More** (`PRIMARY_HREFS` — change the four there). The fifth tab shows the current section's icon and name when you're in one of the More sections. Translucent `bg-surface/80` + blur, content scrolls under it; `<main>` has matching bottom padding on phones. Solid when `prefers-reduced-transparency`. md and up are unchanged.
* **More = a bottom sheet**: the other five sections as tiles (Portfolio greyed, "Soon"), then Account / Data & backup / theme (the sidebar footer). Escape, the scrim, a tap on the handle, or dragging the handle down closes it — the drag follows the finger, and release uses Apple's momentum projection to decide close vs. settle. Focus goes into the sheet and back to More. At rest it uses `translate: none`, not `0`: a transformed ancestor would trap the Data & backup dialog (`position: fixed`) inside the sheet.
* **Nav list is shared**: `components/layout/navItems.tsx` (`NAV_ITEMS`, `routeIndex`, the icon set — 24px, 1.75 stroke, round caps, matching ThemeToggle's). Add a section there, not in Sidebar/TabBar.
* **Footer controls lost their rail-only `max-md:` compact styles** (AccountControl, BackupControl, ThemeToggle): they now render in full in the More sheet.
* **Top bar**: logo tile on phones (no sidebar to carry it) and padding from `env(safe-area-inset-*)`. The installed app already used `statusBarStyle: "black-translucent"`, so the title sat under the clock; with `viewportFit: "cover"` the inset is now real.
* **Viewport** (`app/layout.tsx`): `viewport-fit=cover`, `interactive-widget=resizes-content`; `theme-color` = the top bar colour (`#101413`, `#ffffff` in light — set by THEME_BOOT and ThemeToggle, since the theme is a user choice, not the OS setting).
* **Global phone baseline** (`globals.css`, unlayered, `(pointer: coarse) and (max-width: 767.98px)` only): inputs 16px (iOS zooms anything smaller), buttons/inputs ≥ 44px tall, `scale: .97` on press. Everywhere: no tap-highlight flash, no text inflation, `overscroll-behavior: none` on the page (the app scrolls in `<main>`), `touch-action: manipulation`, controls not text-selectable. Measured at 375×812: every page 0 targets under 44px (was 26–37px on most), 0 inputs under 16px, no horizontal overflow.
* **Needs a real phone**: safe-area padding, the status-bar colour, tap feel and the keyboard can't be verified in browser emulation (mobile-native skill §11). Check on an iPhone, ideally also as an installed Home Screen app.

### 7.36 Six polish changes from the design-skill review (2026-12-01 — owner: "Build all six")

* **Undo instead of "are you sure?"** (`lib/undo.ts`, `components/ui/UndoToast.tsx`, rendered once in AppShell). Every delete happens at once and shows "… deleted · Undo" for 7 s (paused while hovered/focused; above the tab bar on phones, bottom-right on desktop). Undo `put`s the exact same row back — same id, files and all — so it syncs back too. Repos gained `removeWithUndo(id)` (applications, questions, credentials, companies, courses, skills, examples); pages call that, never Dexie. The Vault's **Remove file** holds the Blob in memory and Undo patches the same bytes back. **This supersedes** the delete confirms of §7.18 (certifications), §7.23 (courses), the tracker / examples / interview `confirm()`s and the Companies two-step "Delete this company?". Only the latest deletion can be undone; a new one replaces the toast and the earlier deletion stands.
* **Large title on phones** (`components/layout/LargeTitle.tsx`): the page name, big, with its blurb, at the top of the content; the top bar's small title fades in only once it scrolls away (`useTitleCollapsed` in AppShell). Pages that already open with a big heading mark it `data-page-title` instead and get no LargeTitle (`ownHeading` in TopBar's `TITLES`: Dashboard greeting, Companies, Examples, Certifications, Courses). **GOTCHA:** it's a scroll listener, deliberately not IntersectionObserver + rAF — hidden/background tabs deliver neither, and the title then never came back (same trap as §7.14's `useMounted`). Desktop unchanged.
* **Tab switches are instant on phones**: `app/template.tsx`'s entrance is `md:animate-page-enter`. A tab tap is the most frequent action and iOS doesn't animate it. Desktop keeps the entrance; the More sheet and Quick Look keep their motion.
* **Dashboard Vault tile on phones** is one compact row (three cover-colour swatches, "N of 3 stored", chevron) instead of the tall fanned-cover tile, which left a mostly empty box and pushed the counts below the fold. Desktop keeps the fanned covers.
* **Tracker track filter fades at the edge with more behind it** (`components/ui/ScrollFade.tsx`, a mask that drops away at each end), so "Hospitality" reads as "scroll for more" rather than cut off. Reusable for any sideways-scrolling row.
* **Press feedback everywhere**: `button:active` / `[role=button]:active` → `scale: .97` now applies on desktop too (globals.css, unlayered). Instant in and out — most buttons' `transition-colors` would drop a scale transition anyway.
* **Testing note:** in the hidden preview pane, a full page load can leave a page blank — React 19.2 reveals streamed Suspense content on an animation frame, which a hidden pane may not run. Navigating with the app's own links (or showing the pane) renders it; it's the pane, not the app.

### 7.37 Examples = guided story writer (2026-12-02 — owner picked mockup "B" of three; supersedes §7.24's 2×2 boxes)

* **One STAR part at a time** (`app/examples/page.tsx`, `StoryEditor`): a four-step stepper (Situation, Task, Action, Result — ticked when written, current in Mint, any step clickable), one plain-language question with a short hint and placeholder, one large writing box, Back / Next (Ctrl/⌘ + Enter = next). It opens on the first unwritten part, and focuses the box only after the user changes part (never on load, so a phone doesn't pop its keyboard just for opening a story).
* **"Your answer so far" builds live** beside it (below `xl`, under it): the written parts joined into one paragraph, unwritten parts as faint "…what you did…" gaps, the current part highlighted; clicking a sentence jumps to that part. These are plain `<span>`s, not buttons — the phone rule gives every button a 44px minimum, which would break the paragraph; the stepper is the keyboard route. Spoken-length bar against a 2-minute target (150 wpm), amber past it; Copy. This replaces the old collapsible "Read it back".
* **Saving is unchanged in kind**: text is held locally; a part saves on blur and when you move to another part; everything unsaved is flushed on unmount. No schema change (same `Achievement` fields).
* **Story list**: cards with where-it-happened, a four-segment progress bar, "ready to tell" when all four are written, spoken length, up to three skill chips. Under the list (fewer than six stories, no filter) a prompt card lists what four to six stories usually cover — text only, nothing generated. The header's stat tiles became pills (stories / ready to tell / skills shown). The add bar is one rounded composer ("New story: what did you do?" | "Where?" | Add story).
* **Skills are chips**: Enter or a comma adds one, × or Backspace removes, and tags used on other stories are offered as one-tap "+ tag" suggestions. Evidence stays a single field.
* **Phones** (below `lg`): the list, then a tapped story opens full-screen with "All stories" to go back (the old in-place accordion is gone). The stepper shows letter over label.
* **While loading** the page shows placeholder cards; it used to flash the "start your first story" screen for people who already had stories.

### 7.38 iPhone Home Screen fixes from the owner's screenshots (2026-12-02)

* **Dead strip under the tab bar** (installed app only): with the translucent status bar (`appleWebApp.statusBarStyle: "black-translucent"`), WebKit reports a viewport shorter than the screen, so the page and every `bottom: 0` element stopped ~50px above the glass. `VIEWPORT_BOOT` (layout.tsx, runs before paint, iPhone + `navigator.standalone` only) sets `--sb-gap` = real screen height − `innerHeight` (ignored at 0 or ≥ 100px, i.e. keyboards/windows); `body` is `calc(100dvh + var(--sb-gap))` and the tab bar, More sheet and Undo toast sit `var(--sb-gap)` lower. Self-cancelling: if Apple fixes the bug the gap reads 0. **Only verifiable on a real iPhone** — the emulator never has the bug.
* **Tab bar is solid `bg-surface`**, no backdrop blur (the blur smeared a dark band along the bottom edge on the device). The closed More sheet no longer casts its shadow (it bled up over the bar).
* Phone top bar 48px (was 56); the Vault's "3 documents / Open one to read it here…" intro is hidden on phones (the large title says it); Dashboard tile captions wrap on phones instead of "32 reject…".
* **"4 of 3 stored"**: `countStoredDocuments` counted every résumé row, including the retired Engine A row kept by §7.12. It now counts the three Vault slots that hold a document.

### 7.39 Phone tab bar scrolls and holds every section (2026-12-02 — owner's pick, option B of four; supersedes §7.35's four tabs + More)

* `components/layout/TabBar.tsx`: all nine sections in `NAV_ITEMS` order (Dashboard … Courses), then **Account**. Every tab is the same width (`.tab-scroll` in globals.css: `19vw`, 72–96px) so the icons are evenly spaced — the owner asked for that explicitly. About five show at once; the row scrolls sideways with snap points and a `ScrollFade` edge fade where more is hidden, and it scrolls itself to centre the current section on each route change (instant on first load).
* Phone labels can be shortened with `short` in `navItems.tsx` (only Certifications → "Certificates").
* There is no More sheet any more: the last tab, **Account**, opens the same bottom sheet with Account / Data & backup / theme (drag, scrim, Escape to close). Portfolio ("Soon") isn't on phones.

### 7.40 Skills = native list (2026-12-02 — owner: the page "looks horrible in general"; picked mockup "A" of four, then its clickable prototype)

* `app/skills/page.tsx`: big title (`data-page-title`; `/skills` is `ownHeading` in TopBar) with "12 current · 2 developing · 6 targets"; a round **+** (phones) / **Add skill** (desktop); iOS-style search; one scrolling row of category chips (short names: Engineering, Software, Workshop, People, Other) showing only categories in use; then three grouped lists — **Current, Developing, Targets** — of plain rows: category tag, name, five level dots (or "Planned" for targets), chevron.
* **Tap a row** → the skill editor: in the shared `BottomSheet` on phones (below `lg`), in a sticky side panel on desktop (which always shows the pick, else the first skill). Editor: category picker, name (edit in place), **Stage** switch (Want it / Building it / Have it — leaving Targets lifts level 0 to 1), **Level** as five 36px boxes plus a word (Beginner … Expert; hidden for targets), the note labelled for the stage (Evidence / Progress / Why it matters and the plan — saves while you pause typing, on blur, and on unmount, so closing the sheet never loses it), one primary next step ("Start building it" / "Got it: move to Current"), and Delete (with Undo). **+** opens an add form (name first, category chips, stage) that goes straight to the new skill's editor.
* A new account sees "Map your toolkit" with **Add your first skill**, and loading the track-matched examples as the secondary option. Same data; no schema change.
* `components/ui/BottomSheet.tsx` is now shared (extracted from the tab bar's Account sheet): drag-to-dismiss with momentum projection, scrim, Escape, `--sb-gap`-aware; `hideFrom` picks where it gives way to another layout.
* **GOTCHAS** (both in globals.css' phone-only rules): buttons marked `data-inline` skip the 44px minimum (for deliberately compact parts of a bigger control); fields marked `data-large` keep a font size above 16px — the 16px rule (no iOS zoom) otherwise *shrank* the skill name's 20px title. On phones the list column is `grid-cols-[minmax(0,1fr)]`: an auto column grew to the chip row's width and pushed the list off-screen.

### 7.41 One phone page layout, from ScreenBench (2026-12-03 — owner: "Build all of it")

Design source: the `screenbench` skill (`CareerCommand/.claude/skills/screenbench/`, outside the repo) — ScreenBench's MIT rules translated and adapted: one focal point per screen, grouping by whitespace, a + for adding with the form in a sheet, chips to filter, grouped lists of plain rows, one primary button, ≥44px targets. **Brand still wins**: Mint, dark-first, Geist/Archivo; the ScreenBench styles are layout references only. Its npm package was read, never installed or run. **Not applied**: its 4–5-tab rule — the owner chose the scrolling all-sections tab bar (§7.39).

* **Phones only (below `md`)**; every desktop layout is unchanged. Shared pieces in `components/ui/PhoneList.tsx`: `PhoneTitle` (28px title marked `data-page-title`, count line, round +), `ChipRow` (scrolling filter chips with counts), `ListSection` (small uppercase label + count, then a rounded panel), `ListRow` (lead · title + subtitle · trail · chevron; link or button).
* **Large titles**: a page that renders `PhoneTitle` must be `ownHeading` in TopBar's `TITLES` and must not keep `data-page-title` on its desktop heading (a hidden first match reads as "scrolled away"). `phoneTitle` in `TITLES` makes the collapsed top bar say the same as the phone's large title (Tracker, Interview prep, Certificates).
* **Dashboard** (`components/dashboard/PhoneDashboard.tsx`): date, greeting, one hero strip (open / interviews / offers for the current season, links to the Tracker), Getting started, **Next up** (three, "See all N" expands; title "Follow up · Stantec", when + role underneath; an "Add to calendar" row), then **Your workspace** — one row per section with its live summary. The desktop header, What needs doing and bento grid are wrapped `max-md:hidden`.
* **Tracker**: title + (adds an application), season switcher (the single-year "2026 tracker" label is desktop-only), status **chips** instead of the six stat cards, the distribution bar, track filter, search; Calendar and "+ New application" are desktop-only. Cards are grouped by stage: Interview, Offer, Applied, Draft, Rejected (an unknown status joins the last group rather than vanishing).
* **Certificates**: rows (logo tile, title, issuer · date, "No proof" tag) grouped Needs proof / With proof; a row opens a **sheet** with one primary (Show credential / Attach proof) and Verify / Download / Edit / Delete.
* **Interview, Examples, Courses**: the add form moves into a sheet opened by +; category / skill filters are `ChipRow`s; group headers are the shared uppercase label + count (descriptions desktop-only).
* **Companies**: title + count line + (opens the inline draft), a rounded search field, rows grouped by priority (Dream / Target / Backup / Watching; no priority = Target, as in the sort) with monogram, tagline or "Not researched yet", and app count.
* **Vault**: the shelf-wide Import menu is hidden on phones unless it holds the owner's "Your templates" item (each card has its own Import); the arrow-key tip is desktop-only.
* Measured at 375×812 on all nine pages: no sideways overflow, no tap target under 44px. Desktop checked at 1440: unchanged.

### 7.42 Dashboard tiles back on phones; Courses rebuilt for phones (2026-12-03 — owner: the new front page "just looks like a list"; Courses cards "look horrible")

* **Dashboard on phones = both**: §7.41's top (date, greeting, the open / interviews / offers strip, Next up with Add to calendar) and then the **original bento tiles** two to a row (Vault row, Companies, Tracker breakdown, Interview, Examples, Certifications, Skills, Courses, Portfolio). The "Your workspace" list is gone. The Applications and Interviews-scheduled tiles are `max-md:hidden` — the strip says the same — which keeps the grid even. Desktop unchanged.
* **Courses on phones** (`app/courses/page.tsx`): each course is one row — logo tile (read-only `CourseIcon editable={false}`), title, provider · "Due 9 Dec" / "Late · was due 2 Dec" (red) / "Done 24 Oct" / "No date set", an "In vault" tag, chevron. Empty In progress / Completed groups are hidden on phones (an empty Up next stays as the invitation). **Tapping a row opens `CourseSheet`**: logo (tap to change), editable title and provider, one primary next step (Start this course → Mark as done → Log in the certifications vault, then a "Done and logged" note), the date (native picker), notes, course link + Open course, Builds towards (skills), Remove logo, Delete course (Undo). Desktop rows unchanged.
* `useCourseActions(course)` holds the save / log-in-vault logic for both the desktop `CourseRow` and the phone sheet, so they can't drift.

### 7.43 Home Screen icon and the tab bar covering the page's end (2026-12-03 — owner's iPhone screenshots)

* **Icon**: `public/apple-touch-icon.png` had been a blank black 180×180 square since it was added, so iPhones kept whatever icon they saved earlier (an old "CC"). It's now rendered from `public/icon.svg`'s Mark — Mint and Sage arcs on a **full-bleed** Pine square (iOS applies its own rounded mask; transparent corners would show black) — together with `icon-192.png` and `icon-512.png` for the manifest (`any` + `maskable`). The `apple` icon link is `/apple-touch-icon.png?v=2`. **iOS only reads the icon when the app is added**: remove the Home Screen app and add it again from Safari to see the new one. Re-render with sharp from `icon.svg`'s arcs if the brand Mark changes.
* **The last tiles sat under the tab bar on every long phone page** (not iPhone-only): `app/template.tsx`'s wrapper was `h-full`, so long pages overflowed it, and a scroll container's bottom padding only follows its own children's boxes — `<main>`'s tab-bar clearance (`max-md:pb-[calc(3.5rem+safe-area)]`) was skipped. The wrapper is now `max-md:h-auto max-md:min-h-full` (desktop keeps `h-full`, which the Tracker, Companies and Vault need). Measured at 375×812 with long data: Dashboard, Tracker and Courses all end ~20px above the bar.

### 7.44 Tab bar floating, page zoom, theme symbol (2026-12-03 — owner's iPhone screenshot after re-adding the app)

* **Tab bar floated above a strip of page** on a fresh Home Screen launch: `VIEWPORT_BOOT` measured `--sb-gap` once at boot, and a fresh launch can report the full height at that instant and shrink later with no resize event, so the gap stayed 0. It now re-measures on `load`, `pageshow`, return to the app (`visibilitychange`) and at 150 / 600 / 1500 ms. **Belt and braces**: the bar has an `after:` block (`top-full`, 160px, `bg-surface`) carrying its colour on past its bottom edge, so even an unmeasured launch shows the bar reaching the glass, never a strip of page. Off-screen when the bar is already at the bottom. Only checkable on the iPhone itself.
* **Pages zoomed in when tapped**: double-tap zoom was only blocked on controls (`touch-action: manipulation` on buttons/links); two quick taps on page content zoomed in. `html { touch-action: manipulation }` now covers everything (scrolling and pinch still work). The viewport also has `maximumScale: 1`, which stops iOS's focus zoom; iOS ignores it for pinch-zoom, so it isn't an accessibility lock.
* **Theme switch as a symbol, top right**: `ThemeToggle variant="icon"` (a moon in light, a sun in dark; round, 44px on phones) in `TopBar`, on every page and size. The sidebar row, the Account sheet and the sign-in pill keep theirs.

### 7.45 Practice: daily goals, logged sessions, a five-week calendar (2026-12-04 — owner: "a calendar/tracker … hold myself accountable for learning Python for like 2 hours everyday"; picked the History-calendar mockup)

* **Section 09 Practice** (`app/practice/page.tsx`, maths in `lib/practice.ts`); Portfolio is now 10. In the sidebar and the phone tab bar (calendar-with-tick icon).
* **Data** (Dexie **v10**, synced and backed up like every table): `practiceGoals` (name, `minutesPerDay`, `days` 0=Mon…6=Sun, optional `skillId`, `startDate`) and `practiceSessions` (`goalId`, local `date` YYYY-MM-DD, `minutes`, optional `note`). `practiceGoalRepo.removeWithUndo` deletes a goal **and its sessions** in one transaction and one Undo restores both. **`BACKUP_VERSION` is 9.**
* **Sync guard 4** (`pushCloud`, lib/sync.ts): before each push, read the cloud row's `data->version`; if it's newer than this build's `BACKUP_VERSION`, refuse ("blocked — reload to update"). Every push replaces the whole row, so an outdated client would silently drop tables it doesn't know. One small extra request per push. Copies of the app opened before this deploy don't have the guard: reopen the app on every device after deploying a table change, before using the new feature.
* **Rules** (`lib/practice.ts`, all local dates): a goal is due on its days from its start date. A day's **fraction** = average of each due goal's share of its target (capped at 1); **on target** = every due goal hit. **Streak** = consecutive days ending today on which every due goal hit its target; days with nothing due neither count nor break it; an unfinished today doesn't break it (it counts from yesterday until today is hit). Logging some time without reaching the target doesn't extend the streak — deliberate (owner's goal is "2 hours every day").
* **Page**: phone — `PhoneTitle` ("Friday 4 December · 1h 15m of 2h 45m today", + = new goal), three stats (streak · best, days on target in the window, time logged), the five-week Monday-start calendar (shaded in Mint by fraction; ‹ › pages back five weeks), the selected day (each goal: progress, **+15m / +30m / Log…**, what was logged, Log a session), then a Goals list → full-screen goal detail (streak, this week of weekly target, total, hours per week for four weeks against the target line, Log a session with time left today, recent sessions with delete, Edit goal). Forms (new/edit goal, log session) are `BottomSheet`s. Desktop (`lg`) — today card + goal cards, the stats, the calendar with **one bar per due goal** per day, and a sticky side panel (selected day, goal detail, or a form). Today is read client-side only (`useSyncExternalStore`, re-read on visibility) so server and client never disagree about the date.
* Privacy policy lists "practice goals and the sessions you log"; `LEGAL_UPDATED` 4 December 2026.
* Not built yet: calendar (.ics) reminders, editing a session (delete and re-log). (The Dashboard tile came in §7.47.)

### 7.46 Review pass: small fixes from phone + desktop screenshots (2026-12-05)

* **Getting started step 1 never completed after a reload**: "picked your tracks" was component state, so a reload put it back to "not yet" and the panel could never finish on its own. `useTracks()` now also returns `chosen` (a value is stored under `activeTracks`), which the step reads; the panel waits for `ready` so it doesn't flash "not yet". Until something is chosen the chips show **unticked** (the default is still all three tracks underneath), and the first tap picks only that track. Dismiss stays top right instead of wrapping onto its own row on phones.
* **Tracker (desktop)**: the Track column was 112px, cutting "ENGINEERIN" / "HOSPITALIT"; it's `w-32` now. An empty Applied date hid the browser's "dd/mm/yyyy" mask (`text-transparent` until focused; the calendar icon stays).
* **Dashboard tiles on phones**: "06 · Certifications" wrapped to two lines — phones show "06 · Certificates" (the tab bar's short label). Tile captions join the arrow with a non-breaking space so "→" never sits on a line by itself.
* **Interview rows**: the selection marker took 14px of layout even when transparent, so every unselected question was indented. It's absolutely positioned in the row's padding now.
* Measured at 390×844 with touch emulation (dark and light): no tap target under 44px on any page, no page-level sideways overflow.

### 7.47 Follow-ups from the §7.46 review (2026-12-05 — owner: "build all four ideas")

* **Phone Tracker: "+ 2027" lives in the year switcher.** The start button was a lone row under the large title. Below `md` the switcher now always shows (even with one year) and ends with a **+ {next year}** button (outside the `tablist`, which holds only the year tabs); it opens the same confirm. Desktop is unchanged ("2026 tracker" label + "Start 2027 tracker →" on the right). Year tabs centre their content (`items-center`) so the 44px phone height doesn't leave them top-aligned.
* **Getting started**: track choices are **pills** (rounded-full, the ChipRow look; ticked = accent border on `accent-dim`), `text-sm` on phones. **Dismiss** is a quiet text button top right instead of a boxed one.
* **Practice empty state** (`EmptyState` in `app/practice/page.tsx`): three example goals (Learn Python · 2h every day, CAD exercises · 1h weekdays, Interview answers out loud · 15m weekdays) that **only prefill** the new-goal form (`GoalForm`'s `preset`; nothing saves until Save), **Write your own goal**, and a preview of a made-up five weeks in the calendar's own `HEAT` colours (now exported from `lib/practice.ts`). **Bug fixed:** on desktop "Set your first goal" did nothing: the form only had the side panel of the non-empty layout. The empty layout now has its own side panel (wide screens only; phones keep the sheet, so the form never mounts twice).
* **Dashboard 09 · Practice tile** (`components/dashboard/PracticeTile.tsx`, read-only): streak, this week as seven squares shaded like the calendar (today ringed, future dashed), and "1h of 2h today →" / "Nothing due today →"; with no goals, "0 daily goals set · Set a daily goal →". **Portfolio became a slim full-width strip** (`col-span-6`, phones `col-span-2`, the "Public portfolio" words desktop-only): with nine section tiles a normal-sized Portfolio tile would leave a hole at both three and two columns. This reverses §7.25's "Portfolio is an ordinary tile" for that reason.

### 7.48 Watchlist: postings kept for later (2026-12-08 — owner: "a personal collection" of job ads, e.g. a Prosple internship that opens in two months, that also updates the tracker and can be ticked off)

* **A saved posting is a draft `Application` with `watching: true`** — no new table, so no Dexie or backup version bump and no second list to keep in step. New optional, unindexed fields on `Application` (lib/types.ts): `watching`, `opensDate`, `locations`, `pay`, `startWindow`, `jobType`, `hiringFrom`, `vacancies`, `source`, `checklist: ChecklistItem[]`. Existing `deadline` = apply-by, `jobUrl`/`jobDescription`/`jobCapturedAt` = the saved listing. Saved openings therefore show in the Tracker as Draft and count as "open" on the Dashboard.
* **Page** `/watchlist` (`app/watchlist/page.tsx`, nav code 10; Portfolio is now 11): the job-board split view in the app's tokens — pill filters (status with counts, type, location, sort) + search, list of cards left, full listing right. Phones: chips + list, a tapped opening opens full-screen ("All openings"), the add/edit form is a `BottomSheet`. Desktop edits in the right pane.
* **Phases** (`lib/openings.ts` `phaseOf`): not open yet ("Opening in 2 months") → open now → closing (≤14 days) → closed; once the status leaves Draft it reads Applied / Interview / Offer. All local dates via `parseLocalDate` / `daysUntil`.
* **Checklist**: five default steps (`defaultChecklist`), editable. **Ticking "Submit the application" (`SUBMIT_STEP_ID`) while Draft moves the record to Applied** via `setStatus` (history stays append-only) and stamps `appliedDate`. Un-ticking never rewinds status — the Tracker owns it.
* **Reminders**: new `ActionKind` `"opens"` ("Applications open", Dashboard + `.ics`, default 9 am on the day). Only for `watching` drafts whose `opensDate` is today or later; the existing deadline action covers "Applications close". Both `KIND_META` / `KIND_DOT` maps got an entry.
* **Add form** has a paste box: `parseListing` (plain regexes, nothing sent anywhere) reads labelled facts ("Opens …", "Apply by …", "AUD 40 - 50 / Hour", "Start date …", "5-10 vacancies", a line of cities, "About <Company>") and **fills only blank fields**. Checked against the BHP listing; it is a convenience, the user must review the fields.
* **Deliberately not built**: any fetching or scraping of job boards. Prosple returns 403 to automated requests and its terms restrict business use of its content without permission; the user pastes what they're viewing and the link goes back to the original. Private to the account like every other record.
* Privacy policy "What you put in" now names saved postings; `LEGAL_UPDATED` 8 December 2026.

### 7.49 Watchlist polish: lead with time, degree fit, a timeline (2026-12-08 — owner: "continue from where we left off … improve the existing stuff", from the Watchlist handoff and screenshots)

* **Cards lead with the countdown**: a big "84 days / 12 weeks / 3 months" + "until it opens · 1 Mar 2027" or "left to apply · by 5 Apr" (amber when closing, mint-green when open), then a **key-dates track** (`DateTrack`): Opens → Apply by → Starts evenly spaced, passed points filled, today a dot between them. Meta drops to one quiet line (locations · pay). The detail pane opens with the same countdown and a larger track. `keyDates` / `shortDay` in `lib/openings.ts` (`shortDay` drops the year only for this year).
* **Degree fit, only from the listing**: the parser now keeps the board's "+2 more" as "(+2 more)" in `hiringFrom`. `fitOf(hiringFrom, field)` → yes (named) / maybe (not named but the board hid some) / no / unknown (nothing saved) — never guessed. A **Field** pill (desktop and phones) remembers your field in `localStorage` `cc-watch-field` (a per-device view preference like the theme, not synced); "no" openings are hidden, with "N hidden: the listing doesn't name X · Show all fields". Badges: "Hires X" (ok), "Check the listing · 2 more fields not shown" (info).
* **List | Timeline** switch: the timeline is a months chart of each application window (opens → apply by) from last month to the last saved date (5–13 months), month grid and a today line, bars coloured by phase, legend only for phases shown. The name column is sticky and the chart scrolls sideways on phones; on desktop the grid flips to 7fr/5fr so the chart gets the room. Undated openings are counted, not drawn.
* **Steps show when they're due** (`stepDueIso`): reminder → opens date, CV/cover/submit → apply-by. "by 1 Mar", amber within 7 days, red "was due …" once past; hidden once ticked.
* **Detail**: no link saved → an inline "Paste the listing link" box where the button would be. Remove has an icon and a danger hover (still Undo). Fades in on selection change.
* **Form**: the essentials first (role, company, opens, apply by, link); pay/start/locations/type/vacancies/field/track under **More details** (opens itself when the paste filled any, or when editing a record that has them). Fields the paste filled are tinted and labelled "from the listing" until edited.
* **Layout**: desktop header holds search, the List/Timeline switch and "+ Add"; the pill row holds only filters, and the "Showing N of M" line appears only when something is hidden — so the list and the detail pane start level (the old count line pushed the list down). The grid has an explicit `grid-cols-[minmax(0,1fr)]` on phones (implicit auto columns overflowed, as on Skills §7.40). `data-page-title` stays on `PhoneTitle` only.
* **Empty state**: three steps plus a tilted example card for a made-up "Northwind Engineering", labelled Example, dates relative to today. Nothing is written to the user's records.

### 7.50 Watchlist logos; watched postings out of the Dashboard counts (2026-12-08 — owner: "pls add in the changes that have not been done")

* **Company logos**: new optional `Application.companyLogo?: Blob` (unindexed, so no Dexie/backup version bump; backup and sync already serialise Blobs). Uploaded or pasted images go through `shrinkLogo` (≤160 px PNG) and render through `logoSrc` (the §7.33 cache) on `bg-paper`. One upload serves every row of the same company (`issuerKey(company)`, via a `LogoContext` map). Add it from the form ("Add the company logo", or paste a copied image anywhere in the form; text pastes are untouched) or by tapping the detail pane's tile (a small + shows while there's none). Nothing is fetched from logo services: that would send company names to a third party.
* **Dashboard**: watching drafts are left out of the Applications counter, its bar, "N open" (desktop and phone hero) and the in-flight subtitle; the caption adds "N watching", and with nothing else on the go the subtitle reads "N postings on your watchlist…". The **Tracker tile still counts every status**, matching the Tracker page, where they remain Drafts. Reminders (`collectActions`) still see every row.
* **Detail layout** (owner's screenshot: "fix up the layout … above 'Your steps'", then the description, then the rest): header = logo (56 px, tap to add one) beside company, role, "📍 locations · pay" and a Type tag + fit badge (the phase chip is gone; the countdown says it). One card holds the countdown ("12 weeks / until applications open"), the main action (Pre-register / Open listing, full-width on phones) and the dates line, which in the detail **starts at Today** for postings not open yet. No link saved → the paste-a-link box sits in that card. Edit details / Remove are a quiet icon row under it. **Order below: Your steps → Listing → Opportunity details → Notes.** Track labels show the year only when it changes ("1 Mar 2027 · 5 Apr · 1 Nov").

### 7.51 Watchlist tweaks: header sizes, card row, disciplines (2026-12-08 — owner's desktop screenshot)

* **Header**: "+ Add an opening" is a pill the same size as the List/Timeline switch (both `h-10 w-44`); search is `h-10` too.
* **Card countdown row**: "5 days left to apply" on the left, the date ("by 13 Dec" / "opens 1 Mar 2027") right-aligned (`countdown().when`). The location row and fit badge are indented `px-3` so the pin lines up with the number in the panel above.
* **Disciplines** (`Application.disciplines?: string[]`, unindexed, no version bump): the location row's right side shows up to two short tags ("Mech eng", "Supply chain", "+1"); the detail header shows them all. `DISCIPLINES` in `lib/openings.ts` is a fixed list (engineering branches, software/data, manufacturing, consulting, supply chain, logistics, project management, finance) with the words that name each. **Unset = read from the listing's own words** each time (role title first, then saved listing text and "Hiring students from"; never the company name); the form's "Suits which disciplines" chips save a choice, `[]` = cleared. A paste pre-selects what the listing names, marked "from the listing". Pattern matching only — nothing generated, nothing sent.

### 7.52 Watchlist: This week, Vault documents on steps, next year's intake (2026-12-08 — owner picked ideas 1, 4 and 5 of six mockups)

* **This week** (`ThisWeek`, above the filters on both layouts): what opens and what closes in the next 7 days across every watched draft, ignoring filters. One tile per posting and event — a closing posting shows its next undone step ("Next: Write the cover letter"), not every step due that day; an opening one shows the pre-register step. Day words: Today / Tomorrow / "Mon 14 Dec"; closes tone warn (danger within a day), opens info. Phones scroll it sideways; desktop wraps. Nothing this week → one quiet line with the next date. Tapping a tile selects the opening and clears any filter hiding it.
* **Vault documents on steps** (`StepDocs`): "Tailor my CV" offers Resume / Technical CV, "Write the cover letter" offers the cover letter — whichever the Vault holds. Attaching uses `snapshotVaultDocument` into the existing `submittedResume` / `submittedCover`, so the Tracker shows the same record; a copy, not a link (Vault edits don't rewrite what was sent). Shows name, date, Download, Remove. Empty Vault → a link to put one there. Attaching doesn't tick the step.
* **Next year's intake**: a closed posting (or a rejected one) offers "Watch the 2028 intake" (year from the role title, else "next year's intake"). `nextIntakeOf` makes a new watching draft: role and start window years +1, opens/apply-by +1 year (`addYearIso`), `datesEstimated: true`, `followsId` = the old id, season +1, fresh steps; link, places, pay, type, field, disciplines, logo and the saved listing text (still dated when captured) come along. Nothing looked up. The old posting then links to it. Estimated dates show "≈" on cards, "(est.)" in This week, "(estimated)" on Dashboard/.ics reminders, and a banner in the detail with "Dates are right" / "Edit dates"; saving the form with a changed date also clears the flag. New optional unindexed fields `datesEstimated`, `followsId` — no version bump.

### 7.53 Sidebar rows fill the column (2026-12-08 — owner: the sections are "so tightly compact up top with all that blank space")

* The desktop sidebar's rows (sections + Portfolio) are `flex-1 min-h-9 max-h-16`: they share the column's height evenly, from the old 36 px up to 64 px, so on a ~1000 px window the list reaches the account/backup block. Taller screens stop at 64 px rows. Short windows keep 36 px rows and the nav scrolls on its own (`min-h-0 overflow-y-auto`), leaving the account/backup block in view. The sliding highlight re-measures when its row resizes (ResizeObserver on the active row as well as the nav).

### 7.54 Dashboard fits one screen on desktop (2026-12-08 — owner: "make sure i dont have to scroll down … on the front page"; then "i like the prior 3 row three column strat")

* **Same 3-column bento as before** (Vault 2×2 on the left; Applications · Interviews; Companies · Tracker; Interview · Examples · Certifications; Skills · Courses · Practice; Portfolio strip). A 4×3 rearrangement was tried and rejected by the owner — keep the three columns.
* At `lg` the page is an `h-full` flex column: header → What needs doing → the grid, whose four tile rows share the height left (`grid-rows-[repeat(4,minmax(7.5rem,1fr))_auto]`; the auto row is the Portfolio strip).
* Space savers at `lg`: the date sits above the clock instead of over the greeting; What needs doing shows **3 rows then "Show N more"** (`VISIBLE` in NextActions) with tighter padding; tiles `p-4`, numbers closer, footnotes/bars `mt-auto` to the bottom; Tracker legend in two columns; the Vault drops its description when its own tile is under 20rem tall (container query, `[container-type:size]`); the Portfolio strip is slimmer and **hidden when the window is under 960 px tall** (the sidebar shows Portfolio as Soon).
* Measured with 5 deadlines (3 rows + "Show 2 more"): no scroll at 1709×993 (the owner's window, Portfolio shown) and 1440×900 (Portfolio hidden). A 1366×768 laptop still scrolls about 130 px — four readable tile rows need more height than that. The hidden preview pane never finishes the page-enter animation, which fakes 8 px of overflow; finish animations before measuring.

### 7.55 Start-up splash: the mark draws itself (2026-12-09 — owner: the loading circle is "way too basic"; picked design A of three on a Claude Design canvas)

* `components/auth/Splash.tsx`, shown by `AuthGate` while it checks the session (`stage="signing-in"`) and while `reconcileOnLogin` pulls and merges (`stage="loading"`). Both branches return the same element, so it stays mounted: the logo draws once and the line carries on. Local-only mode (no Supabase) never shows it.
* Look: the Pine tile with the mark's two arcs drawing in (`pathLength=100` dash animation, outer then inner, no glow — brand §06), the Archivo wordmark rising, a 2 px Mint line, and the steps Signing in / Signed in ✓ → Loading your data → Ready (desktop shows all three; phones the current one and "Step N of 3"). Footnote "Saved on this device and in your account"; V0.1 bottom-right on desktop. Theme tokens, so light mode works; the tile stays dark.
* Honest progress: the line moves per stage (0 → 22 % signing in, then eases 22 → 88 % over ~10 s while loading) and never reaches the end; the app replaces the splash the moment data is in — no "Ready" pause. Keyframes `splash-*` in globals.css; reduced motion jumps them to the end state via the global rule.
* `OUTER_ARC` / `INNER_ARC` are exported from `components/brand/Logo.tsx` for it. The design canvas (private to the owner): https://claude.ai/artifact/F4mNB9bU7BYKPQ7GEnLpwY

### 7.56 Splash → app handoff (2026-12-09 — owner: the switch to the Dashboard "doesnt look smooth or seamless")

* When `reconcileOnLogin` succeeds, AuthGate sets `fading` and renders `[children, <Splash stage="ready">]` — the app mounts underneath (its data loads while the splash is still up) and the splash stays in the same tree slot, so nothing redraws. When the splash calls `onGone`, the gate returns `[children]`; the app is not remounted.
* `stage="ready"` (first try, a plain 0.5 s fade, was "an immediate jump" to the owner — so it's a real transition): all three steps ✓ ("Signed in", "Data loaded", "Ready"); the line is taken over from its CSS animation at its current width and runs to 100 % (340 ms); a 220 ms beat; then for 900 ms the **logo tile flies and shrinks into the app's own logo** — `[data-brand-home]` on the Sidebar's LogoTile (desktop) or the TopBar's (phones), the first one with a size — while the wordmark/steps/footnote melt (320 ms) and the screen's background dissolves; it lands exactly over the real tile and the splash is removed.
* Behind it the **app builds in**: the splash sets `html[data-entering]` as the flight starts (cleared 1.65 s later by a timer not tied to the splash, which is gone by then) — `[data-app-chrome]` (sidebar, top bar, tab bar) fades in, `main` rises (14 px, scale .99), and `main .grid > *` tiles rise one after another, 45 ms apart (globals.css). Reduced motion: straight in.
* Only after a load: "Work offline for now" and the sign-in form enter directly. Measured in a test harness (tab must be in front — background tabs don't animate): desktop tile 104 → 32 px, 680 px of travel, lands within 1 px of the sidebar tile; phone 84 → 28 px into the top bar; background 1 → 0, sidebar and main 0 → 1; the app stays mounted throughout.
* **Smoothness pass** (owner: "make it extremely smooth and 60fps"): everything that moves in the hand-off is `transform`/`opacity` (GPU) — the progress line is a full-width bar stretched with `scaleX` (keyframes `splash-bar-*`) instead of animating `width`, so the app mounting underneath can't stall it; the hand-off reads the current stretch with `DOMMatrixReadOnly(getComputedStyle(el).transform).a`. `html[data-entering]` is set at the start of the 220 ms "Ready" beat (its CSS delays count the beat: chrome 440 ms, main 480 ms, tiles 600 ms + 45 ms each), so the style work of starting those animations happens while nothing moves; the flight starts on a fresh `requestAnimationFrame`, and the splash's removal is timed from the flight's real start (a fallback goes straight in if a hidden tab never runs the frame). `ENTER_MS` = 1850 from the beat.
* The canvas mockup (Transition artboard) runs the same timeline with the Web Animations API on the GPU (one shared start time, 42 animations); its static markup is the finished Dashboard if its script doesn't run.

### 7.57 Sidebar footer: a status line and an account menu (2026-12-09 — owner picked option B of four on the "CareerCommand sidebar footer" Claude Design canvas; "remove the V0.1 as well")

* `components/layout/AccountFooter.tsx` replaces the desktop sidebar's AccountControl + BackupControl + ThemeToggle + "v0.1". Top: one status line — the sync state in words with its dot (Saved X ago / Saving… / Offline — saved on this device / Upload paused / Sync failed), plus **Retry** when it needs action. Below: one account row (initials on the Pine gradient, display name via `useDisplayName` else the email's local part, then the email — or **"Backup due"** in amber when there's been no backup for 7 days). The row opens a menu above it: name + email, **Data & backup** (with the last backup's age), **Export a backup now** (opens the panel to show the result), **Sign out** (the same save-first flow; the "changes haven't reached your account" warning appears inside the menu), and Privacy · Terms. Escape or a click elsewhere closes it. No version anywhere; the theme switch is the top bar's.
* Local-only mode (no account): just a "Data & backup" row with the amber dot when due.
* Plumbing: `useAccount()` (components/auth/AccountControl.tsx) now holds the account/sync/sign-out logic, shared with the phone's account sheet (AccountControl, unchanged there); `BackupControl` takes an optional `trigger` render prop (`open`, `exportNow`, `isStale`, `lastLabel`, `busy`) in place of its own button.
* Phones are unchanged (the Account sheet in TabBar keeps its controls).
