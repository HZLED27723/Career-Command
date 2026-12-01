"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AuthGate } from "@/components/auth/AuthGate";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { TabBar } from "./TabBar";
import { LargeTitle } from "./LargeTitle";
import { UndoToastHost } from "@/components/ui/UndoToast";
import { PageBackdrop } from "./PageBackdrop";

/**
 * Pages anyone can read without an account (§7.31). The privacy policy and
 * terms must be reachable before sign-up, so they skip the sign-in gate and
 * the app chrome. They hold no user data.
 */
export const PUBLIC_PATHS = ["/privacy", "/terms"];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (PUBLIC_PATHS.includes(pathname)) {
    return <div className="h-full overflow-auto bg-bg">{children}</div>;
  }
  return (
    <AuthGate>
      <AppChrome pathname={pathname}>{children}</AppChrome>
    </AuthGate>
  );
}

/**
 * True once the page's large title (`[data-page-title]` in <main>) has
 * scrolled out of view — or when the page has none. Re-armed on every route.
 */
function useTitleCollapsed(main: React.RefObject<HTMLElement | null>, pathname: string) {
  // Tied to the page it was measured on, so a new page starts expanded
  // without resetting state in an effect.
  const [state, setState] = useState<{ path: string; collapsed: boolean } | null>(null);
  useEffect(() => {
    const root = main.current;
    if (!root) return;
    // Only a real change re-renders, not every scroll event.
    const setCollapsed = (collapsed: boolean) =>
      setState((p) =>
        p && p.path === pathname && p.collapsed === collapsed ? p : { path: pathname, collapsed },
      );
    let el: Element | null = null;
    let tries = 0;
    let timer: number | undefined;

    // A scroll listener, not IntersectionObserver + rAF: hidden/background
    // tabs deliver neither (the same trap as useMounted on the dashboard,
    // §7.14), and the title would then never come back.
    const check = () => {
      if (!el?.isConnected) el = root.querySelector("[data-page-title]");
      if (!el) return;
      const top = root.getBoundingClientRect().top;
      setCollapsed(el.getBoundingClientRect().bottom <= top + 4);
    };
    // Pages can render their heading after their data loads, so look for it
    // for a moment before deciding there isn't one.
    const find = () => {
      el = root.querySelector("[data-page-title]");
      if (el) return check();
      if (tries++ < 20) timer = window.setTimeout(find, 100);
      else setCollapsed(true);
    };
    find();
    root.addEventListener("scroll", check, { passive: true });
    return () => {
      window.clearTimeout(timer);
      root.removeEventListener("scroll", check);
    };
  }, [main, pathname]);
  return state?.path === pathname ? state.collapsed : false;
}

function AppChrome({ pathname, children }: { pathname: string; children: React.ReactNode }) {
  const main = useRef<HTMLElement>(null);
  const collapsed = useTitleCollapsed(main, pathname);
  return (
    <>
      <div className="flex h-full">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar collapsed={collapsed} />
          {/* On phones the tab bar floats over the page's foot, so the page
              gets matching room at the bottom to scroll clear of it. */}
          <main ref={main} className="relative min-h-0 flex-1 overflow-auto overscroll-contain max-md:pb-[calc(3.5rem+env(safe-area-inset-bottom))] max-md:[scroll-padding-bottom:calc(4.5rem+env(safe-area-inset-bottom))]">
            <PageBackdrop />
            <LargeTitle />
            {children}
          </main>
        </div>
      </div>
      <TabBar />
      <UndoToastHost />
    </>
  );
}
