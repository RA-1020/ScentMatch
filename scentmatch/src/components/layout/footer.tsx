import Link from "next/link";

const DISCOVER_LINKS = [
  { label: "Search", href: "/search" },
  { label: "Trending Dupes", href: "/#trending" },
  { label: "Budget Finds", href: "/#budget" },
  { label: "Browse Accords", href: "/#accords" },
] as const;

const ABOUT_LINKS = [
  { label: "How It Works", href: "#" },
  { label: "About ScentMatch", href: "#" },
] as const;

const LEGAL_LINKS = [
  { label: "Privacy", href: "#" },
  { label: "Terms", href: "#" },
] as const;

const COLUMN_HEADING =
  "font-sans text-xs font-semibold uppercase tracking-[0.2em] text-plum-400";
const COLUMN_LIST = "mt-4 flex flex-col gap-2";
const LINK_STYLE =
  "font-sans text-sm text-plum-300 hover:text-foreground transition-colors duration-200";

export function Footer() {
  return (
    <footer className="border-t border-border bg-plum-950">
      <div className="mx-auto max-w-[1280px] px-6 py-16">
        <span className="font-display text-2xl text-plum-50">ScentMatch</span>

        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
          <div>
            <h3 className={COLUMN_HEADING}>Discover</h3>
            <ul className={COLUMN_LIST}>
              {DISCOVER_LINKS.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className={LINK_STYLE}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className={COLUMN_HEADING}>About</h3>
            <ul className={COLUMN_LIST}>
              {ABOUT_LINKS.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className={LINK_STYLE}>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className={COLUMN_HEADING}>Legal</h3>
            <ul className={COLUMN_LIST}>
              {LEGAL_LINKS.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className={LINK_STYLE}>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="pt-12 text-center font-sans text-xs text-plum-500">
          © 2026 ScentMatch · By Rohaan Ahmad
        </p>
      </div>
    </footer>
  );
}
