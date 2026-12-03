/**
 * Remounts on every route change (unlike layout), giving each page a smooth
 * entrance without any client-side routing tricks.
 *
 * Desktop only. On a phone every route change is a tab-bar tap — the most
 * frequent action in the app — and iOS switches tabs instantly; an entrance
 * there read as lag (§7.36, emil-design-eng: don't animate high-frequency
 * actions). Sheets and Quick Look keep their motion.
 */
export default function Template({
  children,
}: {
  children: React.ReactNode;
}) {
  // `relative` keeps the page above the layout's PageBackdrop.
  //
  // Phones: grow with the page (min-h-full, not h-full). A wrapper pinned to
  // the screen's height let long pages overflow it, and a scroll container's
  // bottom padding only follows its own children's boxes — so <main>'s
  // tab-bar clearance was skipped and the last ~2 tiles stayed under the tab
  // bar (2026-12-03). Desktop keeps h-full: the Tracker, Companies and Vault
  // fill the screen with h-full children.
  return (
    <div className="relative h-full md:animate-page-enter max-md:h-auto max-md:min-h-full">
      {children}
    </div>
  );
}
