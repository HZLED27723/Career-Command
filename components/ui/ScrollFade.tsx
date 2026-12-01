"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type React from "react";

/**
 * A horizontally scrolling row whose edges fade out wherever there's more to
 * scroll to (§7.36). A hard cut ("Hospitali…") doesn't say the row scrolls; a
 * soft fade does, and it disappears once you reach that end. Apple's "scroll
 * edge effect" in place of a divider.
 */
export function ScrollFade({
  className = "",
  children,
  fade = 28,
  scrollRef,
}: {
  className?: string;
  children: ReactNode;
  /** Width of each fade, px. */
  fade?: number;
  /** The scrolling element, for callers that scroll it themselves. */
  scrollRef?: React.RefObject<HTMLDivElement | null>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      const start = el.scrollLeft > 1;
      const end = el.scrollLeft < max - 1;
      setEdges((p) => (p.start === start && p.end === end ? p : { start, end }));
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  const mask =
    edges.start || edges.end
      ? `linear-gradient(90deg, transparent 0, #000 ${edges.start ? fade : 0}px, #000 calc(100% - ${edges.end ? fade : 0}px), transparent 100%)`
      : undefined;

  return (
    <div
      ref={(el) => {
        ref.current = el;
        if (scrollRef) scrollRef.current = el;
      }}
      className={`overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
      style={{ maskImage: mask, WebkitMaskImage: mask }}
    >
      {children}
    </div>
  );
}
