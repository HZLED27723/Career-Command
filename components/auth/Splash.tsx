"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BRAND, INNER_ARC, OUTER_ARC } from "@/components/brand/Logo";

/**
 * The start-up screen (§7.55, design A from the owner's Claude Design canvas):
 * the mark's arcs draw themselves in, the wordmark rises, and a thin Mint line
 * moves with the real stages under three steps.
 *
 *   signing-in  → "Signing in" is the step in progress
 *   loading     → "Signed in" ✓, "Loading your data" in progress
 *   ready       → the hand-off to the app (§7.56), below
 *
 * The hand-off. AuthGate has already mounted the app underneath, so its data
 * loads while this is still up. Then:
 *   1. the line runs from where it is to the end; all three steps tick;
 *   2. a short beat on "Ready";
 *   3. the logo tile flies and shrinks into the app's own logo (the sidebar's
 *      on desktop, the top bar's on phones: `[data-brand-home]`) while the
 *      rest of this screen melts away and the app builds in behind it
 *      (`html[data-entering]` in globals.css);
 *   4. it lands exactly over the real one and this screen is removed.
 * The line never reaches the end before the data is in. It's also the
 * server's first paint: the first two stages are plain CSS.
 */
export type SplashStage = "signing-in" | "loading" | "ready";

const FILL_MS = 340; // line to the end
const HOLD_MS = 220; // the beat on "Ready"
const FLY_MS = 900; // logo home, screen away, app in
/** The app's entrance (globals.css) from when the hook is set, at the start of
 *  the beat: the 12th Dashboard tile starts at 1095 ms and runs 640 ms. */
const ENTER_MS = 1850;

/*
 * Smoothness (§7.56): everything that moves during the hand-off is transform
 * or opacity, so the GPU runs it at the screen's refresh rate even while the
 * app is mounting and loading its data underneath. The one-off style work of
 * starting the app's entrance happens in the beat, while nothing moves, and
 * the flight starts on a fresh frame.
 */

export function Splash({ stage, onGone }: { stage: SplashStage; onGone?: () => void }) {
  const steps = [
    { label: stage === "signing-in" ? "Signing in" : "Signed in", state: stage === "signing-in" ? "now" : "done" },
    {
      label: stage === "ready" ? "Data loaded" : "Loading your data",
      state: stage === "loading" ? "now" : stage === "ready" ? "done" : "todo",
    },
    { label: "Ready", state: stage === "ready" ? "done" : "todo" },
  ] as const;
  const current = stage === "ready" ? steps.length - 1 : steps.findIndex((s) => s.state === "now");

  const bar = useRef<HTMLDivElement>(null);
  const tile = useRef<HTMLSpanElement>(null);
  const [leaving, setLeaving] = useState(false);

  // 1. Take the line over from its CSS animation exactly where it is, and run
  //    it to the end — no jump back or forward.
  useLayoutEffect(() => {
    const el = bar.current;
    if (stage !== "ready" || !el) return;
    // The line is a stretched full-width bar; read the stretch it's at now.
    const at = new DOMMatrixReadOnly(getComputedStyle(el).transform).a;
    el.style.animation = "none";
    el.style.transform = `scaleX(${at})`;
    void el.offsetWidth; // commit the start before transitioning from it
    el.style.transition = `transform ${FILL_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`;
    el.style.transform = "scaleX(1)";
  }, [stage]);

  // 2–4. The beat, then the flight home and the app building in.
  useEffect(() => {
    if (stage !== "ready") return;
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onGone?.();
      return;
    }
    let frame = 0;
    // The beat starts: set the app's entrance going now (its delays count the
    // beat), so its style work is done before anything moves.
    const beat = window.setTimeout(() => {
      root.dataset.entering = "";
      // Ends after this screen is gone, so this timer isn't tied to it.
      window.setTimeout(() => delete root.dataset.entering, ENTER_MS);
    }, FILL_MS);
    const fly = window.setTimeout(() => (frame = requestAnimationFrame(() => {
      const t = tile.current;
      const home = [...document.querySelectorAll<HTMLElement>("[data-brand-home]")].find(
        (el) => el.getBoundingClientRect().width > 0,
      );
      if (t && home) {
        const a = t.getBoundingClientRect();
        const b = home.getBoundingClientRect();
        const dx = b.left + b.width / 2 - (a.left + a.width / 2);
        const dy = b.top + b.height / 2 - (a.top + a.height / 2);
        t.style.transition = `transform ${FLY_MS}ms cubic-bezier(0.65, 0, 0.35, 1)`;
        t.style.transform = `translate(${dx}px, ${dy}px) scale(${b.width / a.width})`;
      } else if (t) {
        // Nowhere to land (shouldn't happen): it fades with the rest.
        t.style.transition = `opacity ${FLY_MS / 2}ms ease, transform ${FLY_MS}ms ease`;
        t.style.opacity = "0";
        t.style.transform = "scale(0.9)";
      }
      setLeaving(true);
      // Counted from when the flight really starts: if the app's first render
      // held up that frame, the splash still waits for the logo to land.
      gone = window.setTimeout(() => onGone?.(), FLY_MS + 60);
    })), FILL_MS + HOLD_MS);
    let gone = 0;
    // A hidden tab runs no frames, so no flight: go straight in after the same
    // time, plus some room for a busy first frame.
    const fallback = window.setTimeout(() => {
      if (!gone) onGone?.();
    }, FILL_MS + HOLD_MS + FLY_MS + 700);
    return () => {
      window.clearTimeout(beat);
      window.clearTimeout(fly);
      window.clearTimeout(gone);
      window.clearTimeout(fallback);
      cancelAnimationFrame(frame);
    };
  }, [stage, onGone]);

  /** Everything but the tile melts away quickly once the flight starts. */
  const melt = {
    opacity: leaving ? 0 : 1,
    transition: "opacity 320ms cubic-bezier(0.4, 0, 0.2, 1)",
  } as const;

  return (
    <div className={`fixed inset-0 z-[100] grid place-items-center overflow-hidden px-6 ${leaving ? "pointer-events-none" : ""}`}>
      {/* The screen itself, with the same quiet dot grid as every page; it
          dissolves to show the app building in underneath. */}
      <div
        aria-hidden
        className="absolute inset-0 bg-bg will-change-[opacity]"
        style={{ opacity: leaving ? 0 : 1, transition: `opacity ${FLY_MS - 200}ms cubic-bezier(0.4, 0, 0.2, 1) 160ms` }}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,var(--color-edge)_1px,transparent_0)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_55%_at_50%_50%,black_20%,transparent_100%)]" />
      </div>

      <div className="relative flex flex-col items-center gap-6 md:gap-7">
        <span
          ref={tile}
          className="relative z-10 grid size-[84px] place-items-center will-change-transform md:size-[104px]"
          style={{
            background: `linear-gradient(135deg, ${BRAND.pineFrom}, ${BRAND.pineTo})`,
            borderRadius: "22.37%",
          }}
        >
          <svg viewBox="0 0 100 100" fill="none" aria-hidden className="aspect-square w-[62%]">
            <path className="splash-arc" pathLength={100} d={OUTER_ARC} stroke={BRAND.mint} strokeWidth={12} strokeLinecap="butt" />
            <path className="splash-arc splash-arc-inner" pathLength={100} d={INNER_ARC} stroke={BRAND.sage} strokeWidth={12} strokeLinecap="butt" />
          </svg>
        </span>

        <p
          className="splash-rise font-brand text-[27px] leading-none whitespace-nowrap text-ink md:text-[34px]"
          style={{ letterSpacing: "-0.035em" }}
        >
          <span style={melt} className="inline-block">
            <span className="font-normal">Career</span>
            <span className="font-bold">Command</span>
          </span>
        </p>

        <div className="splash-rise mt-2 md:mt-3">
          <div style={melt} className="flex flex-col items-center gap-3.5 md:gap-4">
            <div className="h-0.5 w-[220px] overflow-hidden rounded-full bg-edge md:w-[300px]">
              {/* A new element only when loading starts, so that animation
                  starts where signing in left off; "ready" keeps the same one. */}
              <div
                ref={bar}
                key={stage === "signing-in" ? "signing-in" : "loading"}
                className={`h-full w-full origin-left rounded-full bg-accent will-change-transform ${stage === "signing-in" ? "splash-bar-signin" : "splash-bar-load"}`}
              />
            </div>

            {/* Desktop: all three steps. */}
            <ol className="flex gap-[22px] font-mono text-[11px] tracking-[0.14em] uppercase max-md:hidden">
              {steps.map((s, i) => (
                <li key={i} className="flex items-center gap-[7px]">
                  <StepMark state={s.state} />
                  <span className={s.state === "now" ? "text-accent-strong" : s.state === "done" ? "text-ink-muted" : "text-ink-faint"}>
                    {s.label}
                  </span>
                </li>
              ))}
            </ol>

            {/* Phones: the step in progress, and where it sits. */}
            <div className="flex flex-col items-center gap-2 font-mono text-[11px] tracking-[0.14em] uppercase md:hidden">
              <p className="flex items-center gap-2 text-accent-strong">
                <StepMark state={stage === "ready" ? "done" : "now"} />
                {steps[current].label}
              </p>
              <p className="text-ink-faint">
                Step {current + 1} of {steps.length}
              </p>
            </div>
          </div>

          <p role="status" className="sr-only">
            {stage === "ready" ? "Ready" : `${steps[current].label}…`}
          </p>
        </div>
      </div>

      <p style={melt} className="absolute inset-x-0 bottom-[max(2.75rem,env(safe-area-inset-bottom))] text-center text-xs text-ink-faint md:bottom-7">
        Saved on this device and in your account
      </p>
      <p style={melt} className="absolute right-8 bottom-7 font-mono text-[11px] tracking-[0.14em] text-ink-faint max-md:hidden">
        V0.1
      </p>
    </div>
  );
}

function StepMark({ state }: { state: "done" | "now" | "todo" }) {
  if (state === "done")
    return (
      <svg viewBox="0 0 24 24" aria-hidden className="size-3 fill-none" stroke={BRAND.sage} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    );
  if (state === "now") return <span aria-hidden className="size-1.5 animate-pulse-soft rounded-full bg-accent" />;
  return <span aria-hidden className="box-border size-1.5 rounded-full border border-ink-faint" />;
}
