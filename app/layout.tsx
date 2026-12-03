import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Archivo } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/layout/AppShell";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Brand typeface (brand guidelines §05) — the wordmark is always Archivo. */
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "CareerCommand",
    template: "%s · CareerCommand",
  },
  description:
    "Your personal career command center — dual-track resumes, application tracker, interview prep and certifications.",
  applicationName: "CareerCommand",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "CareerCommand",
  },
  icons: {
    icon: "/icon.svg",
    // iOS wants a PNG and applies its own mask + shadow, so this one is a
    // full-bleed square (brand guidelines §03).
    // ?v=2: the old file was a blank black square (2026-12-03); a new URL
    // stops browsers reusing it. iOS still keeps whatever icon it saved when
    // the app was added — re-add to the Home Screen to pick this up.
    apple: "/apple-touch-icon.png?v=2",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // iOS zooms in when a field is focused and never zooms back out; this
  // stops that. iOS ignores it for pinch-zoom (since iOS 10), so people
  // can still zoom by hand — it isn't an accessibility lock (2026-12-03).
  maximumScale: 1,
  // Paint edge to edge; bars pad themselves with env(safe-area-inset-*).
  // Without this every env() inset is 0 (mobile-native skill §7).
  viewportFit: "cover",
  // Android: the keyboard shrinks the layout, so dvh and bottom UI follow it.
  interactiveWidget: "resizes-content",
  // The browser chrome / status bar matches the top bar (--color-surface).
  // The theme is a user choice, not the OS setting, so the light value is
  // swapped in by script (THEME_BOOT here, ThemeToggle on change).
  themeColor: "#101413",
  // Dark by default; the light theme sets `color-scheme: light` in CSS.
  colorScheme: "dark light",
};

/**
 * Applies a saved light-theme choice before first paint, so a light page
 * never flashes dark. Must stay tiny and dependency-free; it runs before
 * React. The key matches THEME_KEY in components/layout/ThemeToggle.tsx.
 */
const THEME_BOOT = `try{if(localStorage.getItem("cc-theme")==="light"){document.documentElement.dataset.theme="light";var t=function(){var m=document.querySelector('meta[name="theme-color"]');if(m)m.content="#ffffff"};t();document.addEventListener("DOMContentLoaded",t)}}catch(e){}`;

/**
 * iPhone Home Screen apps with a translucent status bar (appleWebApp above)
 * hit a long-standing WebKit bug: the reported viewport is shorter than the
 * screen, so the page — and everything pinned to its bottom — stops short and
 * leaves a dead strip under the tab bar (seen on the owner's phone,
 * 2026-12-02). This measures the shortfall as --sb-gap; globals.css extends
 * the page by it and the bottom bars sit that much lower. Only on an iPhone
 * running the installed app; anywhere else, or if Apple fixes the bug, the gap
 * is 0 and nothing changes. A gap of 100px or more is a keyboard or a
 * window, not this bug, and is ignored.
 *
 * Measured again on load, pageshow, return to the app and a few times in the
 * first 1.5 s: a fresh Home Screen launch can report the full height at the
 * very first moment and only shrink afterwards, with no resize event — which
 * left the gap at 0 and the tab bar floating (2026-12-03).
 */
const VIEWPORT_BOOT = `try{if(navigator.standalone===true&&/iPhone/.test(navigator.userAgent)){var r=document.documentElement,f=function(){var p=innerHeight>=innerWidth,full=p?Math.max(screen.width,screen.height):Math.min(screen.width,screen.height),g=full-innerHeight;r.style.setProperty("--sb-gap",(g>0&&g<100?g:0)+"px")};f();addEventListener("resize",f);addEventListener("orientationchange",function(){setTimeout(f,350)});addEventListener("load",f);addEventListener("pageshow",f);document.addEventListener("visibilitychange",function(){if(!document.hidden)f()});[150,600,1500].forEach(function(t){setTimeout(f,t)})}}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${archivo.variable} h-full antialiased`}
      // The boot script may set data-theme before React hydrates.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
        <script dangerouslySetInnerHTML={{ __html: VIEWPORT_BOOT }} />
      </head>
      <body className="overflow-hidden">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
