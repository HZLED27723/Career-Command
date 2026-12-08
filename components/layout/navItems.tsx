/**
 * The app's sections, shared by the desktop sidebar and the phone tab bar so
 * the two can't drift apart. `code` is the sidebar's mono number; `icon` is
 * what the phone shows, because a bare number means nothing at a glance.
 */

type IconProps = { className?: string };

/** One family: 24px grid, 1.75 stroke, round caps — same as ThemeToggle's. */
function Glyph({ className = "size-6", children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={`${className} fill-none stroke-current`}
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export const DashboardIcon = (p: IconProps) => (
  <Glyph {...p}>
    <rect x="3.5" y="3.5" width="7" height="8" rx="1.5" />
    <rect x="13.5" y="3.5" width="7" height="5" rx="1.5" />
    <rect x="13.5" y="11.5" width="7" height="9" rx="1.5" />
    <rect x="3.5" y="14.5" width="7" height="6" rx="1.5" />
  </Glyph>
);

export const VaultIcon = (p: IconProps) => (
  <Glyph {...p}>
    <path d="M7 3.5h7l4.5 4.5v12.5H7z" />
    <path d="M14 3.5V8h4.5" />
    <path d="M10 12.5h5.5M10 16h5.5" />
    <path d="M4.5 7v14.5H15" />
  </Glyph>
);

export const CompaniesIcon = (p: IconProps) => (
  <Glyph {...p}>
    <path d="M4 20.5V5.5l8-2v17" />
    <path d="M12 8.5l8 2.5v9.5" />
    <path d="M2.5 20.5h19" />
    <path d="M7.5 8.5v.01M7.5 12v.01M7.5 15.5v.01M15.5 13.5v.01M15.5 17v.01" />
  </Glyph>
);

export const TrackerIcon = (p: IconProps) => (
  <Glyph {...p}>
    <rect x="4.5" y="4.5" width="15" height="16" rx="2" />
    <path d="M9 3v3M15 3v3" />
    <path d="M8 11l1.5 1.5L12 10M8 16l1.5 1.5L12 15M14.5 11.5h2M14.5 16.5h2" />
  </Glyph>
);

export const InterviewIcon = (p: IconProps) => (
  <Glyph {...p}>
    <path d="M4 5.5h16v10H11l-4.5 4v-4H4z" />
    <path d="M8 9.5h8M8 12.5h5" />
  </Glyph>
);

export const ExamplesIcon = (p: IconProps) => (
  <Glyph {...p}>
    <path d="M12 6.5c-1.8-1.4-4.3-2-7.5-2v14c3.2 0 5.7.6 7.5 2 1.8-1.4 4.3-2 7.5-2v-14c-3.2 0-5.7.6-7.5 2z" />
    <path d="M12 6.5v14" />
  </Glyph>
);

export const CertificationsIcon = (p: IconProps) => (
  <Glyph {...p}>
    <circle cx="12" cy="9.5" r="5.5" />
    <path d="M9 14.5l-1.5 6 4.5-2.5 4.5 2.5-1.5-6" />
  </Glyph>
);

export const SkillsIcon = (p: IconProps) => (
  <Glyph {...p}>
    <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
    <circle cx="15" cy="7" r="2" />
    <circle cx="9" cy="17" r="2" />
  </Glyph>
);

export const CoursesIcon = (p: IconProps) => (
  <Glyph {...p}>
    <path d="M2.5 9.5L12 5l9.5 4.5L12 14z" />
    <path d="M6.5 11.5v4.5c3.3 2.3 7.7 2.3 11 0v-4.5" />
    <path d="M21.5 9.5v5" />
  </Glyph>
);

/** A calendar with a tick: days kept. */
export const PracticeIcon = (p: IconProps) => (
  <Glyph {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M3.5 9.5h17M8 3v4M16 3v4" />
    <path d="M8.5 14.5l2.5 2.5 4.5-4.5" />
  </Glyph>
);

/** A bookmark with a tick: postings kept for later. */
export const WatchlistIcon = (p: IconProps) => (
  <Glyph {...p}>
    <path d="M6.5 3.5h11a1 1 0 0 1 1 1v16l-6.5-4-6.5 4v-16a1 1 0 0 1 1-1z" />
    <path d="M9.5 10l2 2 3.5-3.5" />
  </Glyph>
);

export const PortfolioIcon = (p: IconProps) => (
  <Glyph {...p}>
    <rect x="3.5" y="7.5" width="17" height="12" rx="2" />
    <path d="M9 7.5V5.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    <path d="M3.5 12.5h17" />
  </Glyph>
);

export const AccountIcon = (p: IconProps) => (
  <Glyph {...p}>
    <circle cx="12" cy="8.5" r="3.5" />
    <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
  </Glyph>
);

export const NAV_ITEMS = [
  { href: "/", label: "Dashboard", code: "00", Icon: DashboardIcon },
  { href: "/workspace", label: "Vault", code: "01", Icon: VaultIcon },
  { href: "/companies", label: "Companies", code: "02", Icon: CompaniesIcon },
  { href: "/tracker", label: "Tracker", code: "03", Icon: TrackerIcon },
  { href: "/interview", label: "Interview", code: "04", Icon: InterviewIcon },
  { href: "/examples", label: "Examples", code: "05", Icon: ExamplesIcon },
  { href: "/certifications", label: "Certifications", short: "Certificates", code: "06", Icon: CertificationsIcon },
  { href: "/skills", label: "Skills", code: "07", Icon: SkillsIcon },
  { href: "/courses", label: "Courses", code: "08", Icon: CoursesIcon },
  { href: "/practice", label: "Practice", code: "09", Icon: PracticeIcon },
  { href: "/watchlist", label: "Watchlist", code: "10", Icon: WatchlistIcon },
] as const satisfies readonly {
  href: string;
  label: string;
  /** Phone tab bar label when the full one doesn't fit a tab. */
  short?: string;
  code: string;
  Icon: (p: IconProps) => React.JSX.Element;
}[];

export type NavItem = (typeof NAV_ITEMS)[number] & { short?: string };

/** Index of the section a path belongs to, or -1. */
export const routeIndex = (pathname: string) =>
  NAV_ITEMS.findIndex((item) =>
    item.href === "/" ? pathname === "/" : pathname.startsWith(item.href),
  );
