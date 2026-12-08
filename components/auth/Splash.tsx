import { BRAND, INNER_ARC, OUTER_ARC } from "@/components/brand/Logo";

/**
 * The start-up screen (§7.55, design A from the owner's Claude Design canvas):
 * the mark's arcs draw themselves in, the wordmark rises, and a thin Mint line
 * moves with the real stages under three steps.
 *
 *   signing-in  → "Signing in" is the step in progress
 *   loading     → "Signed in" ✓, "Loading your data" in progress
 *
 * There is no "Ready" moment: the app replaces this screen the instant the
 * data is in, so nothing waits on an animation. The line never reaches the
 * end for the same reason. Rendered by AuthGate, so it's also the server's
 * first paint — plain CSS animations, no effects needed.
 */
export type SplashStage = "signing-in" | "loading";

export function Splash({ stage }: { stage: SplashStage }) {
  const steps = [
    { label: stage === "signing-in" ? "Signing in" : "Signed in", state: stage === "signing-in" ? "now" : "done" },
    { label: "Loading your data", state: stage === "loading" ? "now" : "todo" },
    { label: "Ready", state: "todo" },
  ] as const;
  const current = steps.findIndex((s) => s.state === "now");

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden bg-bg px-6">
      {/* The same quiet dot grid as every page's backdrop. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,var(--color-edge)_1px,transparent_0)] bg-[size:24px_24px] [mask-image:radial-gradient(ellipse_60%_55%_at_50%_50%,black_20%,transparent_100%)]"
      />

      <div className="relative flex flex-col items-center gap-6 md:gap-7">
        <span
          className="grid size-[84px] place-items-center md:size-[104px]"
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
          <span className="font-normal">Career</span>
          <span className="font-bold">Command</span>
        </p>

        <div className="splash-rise mt-2 flex flex-col items-center gap-3.5 md:mt-3 md:gap-4">
          <div className="h-0.5 w-[220px] overflow-hidden rounded-full bg-edge md:w-[300px]">
            {/* Keyed by stage so each stage's animation starts where the last left off. */}
            <div
              key={stage}
              className={`h-full rounded-full bg-accent ${stage === "signing-in" ? "splash-bar-signin" : "splash-bar-load"}`}
            />
          </div>

          {/* Desktop: all three steps. */}
          <ol className="flex gap-[22px] font-mono text-[11px] tracking-[0.14em] uppercase max-md:hidden">
            {steps.map((s) => (
              <li key={s.label} className="flex items-center gap-[7px]">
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
              <StepMark state="now" />
              {steps[current].label}
            </p>
            <p className="text-ink-faint">
              Step {current + 1} of {steps.length}
            </p>
          </div>

          <p role="status" className="sr-only">
            {steps[current].label}…
          </p>
        </div>
      </div>

      <p className="absolute inset-x-0 bottom-[max(2.75rem,env(safe-area-inset-bottom))] text-center text-xs text-ink-faint md:bottom-7">
        Saved on this device and in your account
      </p>
      <p className="absolute right-8 bottom-7 font-mono text-[11px] tracking-[0.14em] text-ink-faint max-md:hidden">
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
