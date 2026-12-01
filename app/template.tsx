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
  return <div className="relative h-full md:animate-page-enter">{children}</div>;
}
