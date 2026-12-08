"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  onSyncInfo,
  retrySync,
  signOutAndForget,
  type SyncInfo,
} from "@/lib/sync";

/**
 * The signed-in account and the real state of its data: email, sync state
 * (with its words, dot and tone), and the save-first sign-out (§7.31). Shared
 * by the phone's account sheet (AccountControl) and the desktop sidebar's
 * footer (AccountFooter, §7.57). `email` is null in local-only mode.
 */
export function useAccount() {
  const [email, setEmail] = useState<string | null>(null);
  const [sync, setSync] = useState<SyncInfo>({
    state: "idle",
    lastSyncedAt: null,
    pending: false,
  });
  const [signingOut, setSigningOut] = useState(false);
  /** Set when signing out would leave unsaved changes on this device. */
  const [unsavedWarning, setUnsavedWarning] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!supabase) return;
    supabase.auth
      .getUser()
      .then(({ data }) => setEmail(data.user?.email ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) =>
      setEmail(s?.user?.email ?? null),
    );
    const off = onSyncInfo(setSync);
    // Keep "3 min ago" honest without a per-frame timer.
    const tick = setInterval(() => setNow(Date.now()), 30_000);
    return () => {
      sub.subscription.unsubscribe();
      off();
      clearInterval(tick);
    };
  }, []);

  /**
   * Save anything outstanding, then sign out and clear this device's copy
   * (§7.31). If something couldn't be saved, ask before leaving it here.
   */
  const signOut = async (keepUnsaved = false) => {
    setSigningOut(true);
    try {
      const { signedOut } = await signOutAndForget({ keepUnsaved });
      if (!signedOut) setUnsavedWarning(true);
    } finally {
      setSigningOut(false);
    }
  };

  return {
    email: supabase ? email : null,
    sync,
    ...describe(sync, now),
    needsAction: sync.state === "error" || sync.state === "blocked",
    signOut,
    signingOut,
    unsavedWarning,
    dismissUnsavedWarning: () => setUnsavedWarning(false),
    retry: () => void retrySync(),
  };
}

/**
 * The phone account sheet's row: signed-in email, real sync state, sign out.
 * Renders nothing when cloud sync isn't configured (local-only mode).
 *
 * The label reflects what actually happened to the data — it is never a
 * restatement of "you are logged in".
 */
export function AccountControl() {
  const {
    email,
    sync,
    dot,
    label,
    tone,
    needsAction,
    signOut,
    signingOut,
    unsavedWarning,
    dismissUnsavedWarning,
  } = useAccount();
  const setUnsavedWarning = (v: false) => v === false && dismissUnsavedWarning();

  if (!email) return null;

  return (
    <div
      className={`rounded-sm border bg-panel/60 px-2 py-1.5 ${
        needsAction ? "border-warn/40" : "border-edge"
      }`}
    >
      <div className="flex items-center gap-1.5">
        <span className={`size-1.5 shrink-0 rounded-full ${dot}`} />
        <span
          className="min-w-0 flex-1 truncate text-[11px] text-ink-muted"
          title={email}
        >
          {email}
        </span>
        <button
          onClick={() => void signOut()}
          disabled={signingOut}
          title={
            sync.pending
              ? "Saves your pending changes, signs out and clears this device"
              : "Signs out and clears your records from this device"
          }
          className="shrink-0 font-mono text-[10px] uppercase tracking-widest text-ink-faint transition-colors hover:text-danger disabled:opacity-50"
        >
          {signingOut ? "Saving…" : "Sign out"}
        </button>
      </div>

      <p
        className={`mt-0.5 font-mono text-[10px] uppercase tracking-widest ${tone}`}
        title={sync.detail}
      >
        {label}
      </p>

      {unsavedWarning && (
        <div className="mt-1">
          <p className="text-[10px] leading-snug text-warn">
            Some changes haven&apos;t reached your account yet. Signing out now
            keeps them on this device so they aren&apos;t lost.
          </p>
          <div className="mt-1 flex gap-2">
            <button
              onClick={() => void signOut(true)}
              disabled={signingOut}
              className="rounded-sm border border-edge-strong px-2 py-0.5 text-[10px] font-medium text-ink-muted transition-colors hover:border-danger hover:text-danger disabled:opacity-50"
            >
              Sign out anyway
            </button>
            <button
              onClick={() => setUnsavedWarning(false)}
              className="text-[10px] text-ink-faint transition-colors hover:text-ink"
            >
              Stay
            </button>
          </div>
        </div>
      )}

      {/* Status is conveyed in words, not only by the dot's colour. */}
      {needsAction && (
        <div className="mt-1">
          <p className="text-[10px] leading-snug text-ink-muted">
            {sync.detail ??
              "Your changes are saved on this device but aren't reaching the cloud."}
          </p>
          <button
            onClick={() => void retrySync()}
            className="mt-1 rounded-sm border border-edge-strong px-2 py-0.5 text-[10px] font-medium text-ink-muted transition-colors hover:border-accent hover:text-ink"
          >
            Try again
          </button>
        </div>
      )}
    </div>
  );
}

function describe(sync: SyncInfo, now: number) {
  switch (sync.state) {
    case "syncing":
      return {
        dot: "bg-warn animate-pulse-soft",
        label: "Saving…",
        tone: "text-ink-faint",
      };
    case "synced":
      return {
        dot: "bg-accent",
        label: `Saved ${relative(sync.lastSyncedAt, now)}`,
        tone: "text-ink-faint",
      };
    case "offline":
      return {
        dot: "bg-warn",
        label: "Offline — saved on this device",
        tone: "text-warn",
      };
    case "blocked":
      return {
        dot: "bg-warn",
        label: "Upload paused",
        tone: "text-warn",
      };
    case "error":
      return { dot: "bg-danger", label: "Sync failed", tone: "text-danger" };
    default:
      return {
        dot: "bg-ink-faint",
        label: "Not syncing",
        tone: "text-ink-faint",
      };
  }
}

function relative(iso: string | null, now: number): string {
  if (!iso) return "locally";
  const diff = now - new Date(iso).getTime();
  if (diff < 60_000) return "just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)} min ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)} h ago`;
  return `${Math.floor(diff / 86_400_000)} d ago`;
}
