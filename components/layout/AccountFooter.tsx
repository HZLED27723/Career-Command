"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAccount } from "@/components/auth/AccountControl";
import { BackupControl, type BackupTrigger } from "@/components/layout/BackupControl";
import { BRAND } from "@/components/brand/Logo";
import { useDisplayName } from "@/lib/owner";

/**
 * The desktop sidebar's footer (§7.57, option B of the owner's Claude Design
 * canvas): one status line for your data, and one account row whose menu
 * holds Data & backup, Export a backup now and Sign out. The theme switch
 * lives in the top bar; the version isn't shown.
 *
 * Problems surface without opening anything: the status line turns amber or
 * red in words ("Offline · saved here", "Sync failed" + Retry), and a backup
 * older than 7 days turns the row's second line amber ("Backup due"; the age is in the menu).
 * Local-only mode (no account) keeps just a Data & backup row.
 */
export function AccountFooter() {
  const acct = useAccount();
  const name = useDisplayName();

  // Local-only: nothing to sign in or out of; backups still matter most.
  if (!acct.email)
    return (
      <BackupControl
        trigger={(b) => (
          <button
            onClick={b.open}
            title={b.isStale ? "No recent backup — export your data to stay safe" : `Last backup ${b.lastLabel}`}
            className="flex min-h-10 w-full items-center gap-2.5 rounded-lg border border-edge bg-panel px-3 text-left text-[13px] text-ink-muted transition-colors hover:border-edge-strong hover:text-ink"
          >
            <ShieldIcon className={b.isStale ? "text-warn" : ""} />
            <span className="flex-1">Data &amp; backup</span>
            {b.isStale && <span className="size-1.5 rounded-full bg-warn" />}
          </button>
        )}
      />
    );

  return <SignedInFooter acct={acct} name={name ?? null} />;
}

function SignedInFooter({ acct, name }: { acct: ReturnType<typeof useAccount>; name: string | null }) {
  const email = acct.email!;
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  // Close on a click elsewhere or Escape; a sign-out warning keeps it open.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node) && !acct.unsavedWarning) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, acct.unsavedWarning]);

  // A warning appears only after a sign-out attempt from the menu: keep it in view.
  useEffect(() => {
    if (acct.unsavedWarning) setOpen(true);
  }, [acct.unsavedWarning]);

  const shown = name || email.split("@")[0];
  const initials = (name ? name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("") : email.slice(0, 2)).toUpperCase();

  return (
    <BackupControl
      trigger={(b) => (
        <div ref={root} className="relative flex flex-col gap-1.5">
          {/* The state of your data, in words. */}
          <p className="flex min-h-5 items-center gap-2 px-1.5" title={acct.sync.detail}>
            <span className={`size-1.5 shrink-0 rounded-full ${acct.dot}`} />
            <span className={`min-w-0 flex-1 truncate font-mono text-[10px] tracking-widest uppercase ${acct.tone}`}>
              {acct.label}
            </span>
            {acct.needsAction && (
              <button
                onClick={acct.retry}
                className="shrink-0 font-mono text-[10px] tracking-widest text-accent uppercase transition-colors hover:text-accent-strong"
              >
                Retry
              </button>
            )}
          </p>

          {open && <AccountMenu acct={acct} b={b} name={shown} email={email} close={() => setOpen(false)} />}

          <button
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            title={b.isStale ? `No backup in the last 7 days (last: ${b.lastLabel})` : email}
            className={`flex min-h-11 w-full items-center gap-2.5 rounded-[10px] border bg-panel py-1.5 pr-2.5 pl-2 text-left transition-colors hover:border-edge-strong ${
              open ? "border-edge-strong" : "border-edge"
            }`}
          >
            <span
              aria-hidden
              className="grid size-7 shrink-0 place-items-center rounded-full font-mono text-[10px] font-semibold"
              style={{ background: `linear-gradient(135deg, ${BRAND.pineFrom}, ${BRAND.pineTo})`, color: BRAND.mint }}
            >
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] text-ink">{shown}</span>
              <span className={`block truncate text-[11px] ${b.isStale ? "text-warn" : "text-ink-faint"}`}>
                {b.isStale ? "Backup due" : email}
              </span>
            </span>
            <svg
              viewBox="0 0 24 24"
              aria-hidden
              className={`size-3.5 shrink-0 fill-none stroke-ink-muted transition-transform duration-200 ${open ? "" : "rotate-180"}`}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M7 15l5-5 5 5" />
            </svg>
          </button>
        </div>
      )}
    />
  );
}

function AccountMenu({
  acct,
  b,
  name,
  email,
  close,
}: {
  acct: ReturnType<typeof useAccount>;
  b: BackupTrigger;
  name: string;
  email: string;
  close: () => void;
}) {
  const item =
    "flex min-h-9 w-full items-center gap-2.5 rounded-md px-2 text-left text-[13px] transition-colors hover:bg-panel disabled:opacity-50";
  return (
    <div
      role="menu"
      aria-label="Account"
      className="absolute inset-x-0 bottom-full z-50 mb-2 animate-fade-in rounded-[10px] border border-edge-strong bg-raised p-1.5 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.9)]"
    >
      <div className="border-b border-edge px-2 pt-1.5 pb-2.5">
        <p className="truncate text-[13px] text-ink">{name}</p>
        <p className="mt-0.5 truncate text-[11px] text-ink-faint" title={email}>
          {email}
        </p>
      </div>

      {acct.unsavedWarning ? (
        // Signing out would leave changes that haven't reached the account.
        <div className="px-2 py-2.5">
          <p className="text-[12px] leading-snug text-warn">
            Some changes haven&apos;t reached your account yet. Signing out now keeps them on this device so they
            aren&apos;t lost.
          </p>
          <div className="mt-2 flex gap-2">
            <button
              onClick={() => void acct.signOut(true)}
              disabled={acct.signingOut}
              className="rounded-md border border-edge-strong px-2.5 py-1 text-[12px] text-ink-muted transition-colors hover:border-danger hover:text-danger disabled:opacity-50"
            >
              Sign out anyway
            </button>
            <button
              onClick={acct.dismissUnsavedWarning}
              className="px-1 text-[12px] text-ink-faint transition-colors hover:text-ink"
            >
              Stay
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col pt-1">
          <button
            role="menuitem"
            onClick={() => {
              close();
              b.open();
            }}
            className={`${item} text-ink`}
          >
            <ShieldIcon className={b.isStale ? "text-warn" : "text-ink-muted"} />
            <span className="flex-1">Data &amp; backup</span>
            <span className={`font-mono text-[10px] ${b.isStale ? "text-warn" : "text-ink-faint"}`}>{b.lastLabel}</span>
          </button>
          <button
            role="menuitem"
            disabled={b.busy}
            onClick={() => {
              close();
              b.exportNow();
            }}
            className={`${item} text-ink-muted hover:text-ink`}
          >
            <svg viewBox="0 0 24 24" aria-hidden className="size-4 shrink-0 fill-none stroke-current" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
            </svg>
            Export a backup now
          </button>
          <button
            role="menuitem"
            disabled={acct.signingOut}
            title={
              acct.sync.pending
                ? "Saves your pending changes, signs out and clears this device"
                : "Signs out and clears your records from this device"
            }
            onClick={() => void acct.signOut()}
            className={`${item} text-ink-muted hover:text-danger`}
          >
            <svg viewBox="0 0 24 24" aria-hidden className="size-4 shrink-0 fill-none stroke-current" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" />
              <path d="M10 16l-4-4 4-4M6 12h10" />
            </svg>
            {acct.signingOut ? "Saving and signing out…" : "Sign out"}
          </button>
        </div>
      )}

      <div className="mt-1 flex gap-3 border-t border-edge px-2 pt-2 pb-1 font-mono text-[10px] tracking-wider text-ink-faint">
        <Link href="/privacy" className="transition-colors hover:text-ink">
          Privacy
        </Link>
        <Link href="/terms" className="transition-colors hover:text-ink">
          Terms
        </Link>
      </div>
    </div>
  );
}

function ShieldIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={`size-4 shrink-0 fill-none stroke-current ${className}`}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}
