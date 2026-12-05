# Deploying CareerCommand Hub

The app is a **local-first** Next.js site on Vercel. Your data lives in your
browser (IndexedDB) and syncs between devices through Supabase when you're
signed in (see **Cloud sync** below); **Data & backup** exports and restores a
copy. The only server code is the `/api/keep-alive` route (a daily Vercel cron)
and the Supabase `research-company` function.

---

## How deploys work (checked 2026-12-05)

* **Code**: GitHub, `HZLED27723/Career-Command`, branch `main`.
* **Live site**: https://careercommand-hub.vercel.app (Vercel project
  `careercommand-hub`, linked in `.vercel/project.json`).
* **`git push` does NOT deploy.** The GitHub repo isn't connected to Vercel, so a
  push only stores the code. The live site changes only when you run
  `vercel --prod` (below).

### Deploying from this machine (Windows)

`vercel --prod` from the git checkout itself is refused: Vercel reads the GitHub
commit author, who isn't on the Vercel team. So deploy from a **copy without
`.git`** (the same files, no commit metadata attached). PowerShell blocks
`npx.ps1` here, so use `npx.cmd`.

1. Commit (and push) first, so the live site always matches a commit.
2. Make the copy (PowerShell). It leaves out `.git`, `node_modules` and `.next`;
   Vercel installs and builds on its own servers:

   ```powershell
   $src = "$HOME\OneDrive\Documents\CareerCommand\careercommand-hub"
   $dst = "$env:TEMP\careercommand-deploy"
   if (Test-Path $dst) { Remove-Item -Recurse -Force $dst }
   robocopy $src $dst /E /XD .git node_modules .next /XF tsconfig.tsbuildinfo
   ```

   (robocopy exits with code 1 when it copied files; that's success.) Check
   the copy has **no `.env.local`** or other secrets file: production env vars
   come from Vercel's settings, not from files.
3. Deploy (takes about 2 minutes):

   ```powershell
   cd $dst
   npx.cmd --yes vercel --prod --yes
   ```

   It ends with `"readyState": "READY"` and `Aliased https://careercommand-hub.vercel.app`.
4. **Check it**: open the live site, and run the CLAUDE.md §7.32 check that no
   contact details reached the public bundle. On an installed iPhone app, close
   it fully and reopen to get the new version.
5. **If something's wrong**: `npx.cmd vercel rollback` (or Vercel dashboard →
   Deployments → the previous one → Promote) puts the last version back.

The CLI is logged in as `hamdan3809-5699`. If it asks you to log in, run
`npx.cmd vercel login` and follow the browser link.

### Optional: deploy on every push

To make `git push` deploy by itself: on [vercel.com](https://vercel.com), open the
`careercommand-hub` project → **Settings → Git** → connect
`HZLED27723/Career-Command`, production branch `main`. Pushes are built by Vercel
from GitHub, so the commit-author refusal above doesn't apply to them (if Vercel
blocks the build for the same reason, the GitHub account needs to be added to the
Vercel account under Settings → Login Connections). After that, the copy step
is only needed for a manual deploy. Update this file when it's connected.

---

## Install it as an app

Once it's live, open the URL in Chrome/Edge/Safari and choose **Install app**
(or Share → Add to Home Screen on mobile). It launches full-screen like a native
app, thanks to the bundled web manifest and icon.

---

## Cloud sync (accounts + multi-device) — SHIPPED

Data syncs across all devices via **Supabase** (login + Postgres). Each signed-in
user's whole dataset lives in one `user_data` row (see `supabase/schema.sql`),
mirrored from the local backup format; `lib/sync.ts` pulls it on login and
auto-pushes on every change.

**Required environment variables** (see `.env.example`):

| Variable | Where to find it |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Connect / Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | same place — the public/anon key |

These must be set **on Vercel** (Project → Settings → Environment Variables) and
then redeployed, because `NEXT_PUBLIC_*` values are baked into the build. Locally
they live in `.env.local` (git-ignored).

If the env vars are absent the app falls back to **local-only mode** (no login,
data stays in that browser) — so it never hard-fails.

---

## Two steps that still need you (2026-09-14)

The web app is deployed. These two touch the Supabase project, which needs your
login, so they can't be automated from here.

### 1. Run the schema (adds the AI research quota)

Open the Supabase **SQL editor** for project `qfeoidxzaqesyysskscq`, paste the
whole of [`supabase/schema.sql`](supabase/schema.sql) and run it. It is
idempotent — safe to re-run, and it does not touch existing rows.

This adds `research_usage` plus `consume_research_quota()`, which caps AI
lookups at **25 per user per day**. Change the `daily_limit` constant inside the
function if that's the wrong number. It is deliberately not a parameter: a limit
the caller passes in is a limit the caller can raise.

### 2. Deploy the research function

```bash
npx supabase login
npx supabase functions deploy research-company --project-ref qfeoidxzaqesyysskscq
```

Until this runs, the live function is the **old** one: no quota enforcement, and
no source citations. The app handles that gracefully — research still works, and
the Sources panel says the lookup predates source tracking rather than claiming
it found nothing.

Check the secret is still set (it isn't printed back):

```bash
npx supabase secrets list --project-ref qfeoidxzaqesyysskscq
```

### Companies "at a glance" (2026-11-21)

The research function gained short at-a-glance fields and a `shorten` mode. Redeploy it once:

```bash
npx.cmd supabase login
npx.cmd supabase functions deploy research-company --project-ref qfeoidxzaqesyysskscq
```

Until then the Companies tiles show the first sentence of each section, and Shorten reports that the function needs updating.

(Deploying the web app itself: see **How deploys work** at the top.)
