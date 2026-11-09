import { Link } from "react-router-dom";

export interface SiteNavLink {
  href: string;
  label: string;
}

interface SiteHeaderProps {
  nav: SiteNavLink[];
  /** Where the wordmark points — an in-page anchor on the landing, "/" elsewhere. */
  homeHref?: string;
  /** Small line above the wordmark, used by the document pages. */
  issue?: string | null;
  /** Small line under the wordmark. Omitted by default. */
  tagline?: string | null;
}

/**
 * Site chrome shared by the landing page and the document pages:
 * wordmark on the left, section nav plus planner CTA on the right. The
 * document pages pass an `issue` line; the landing stays a bare bar.
 */
export default function SiteHeader({
  nav,
  homeHref = "#top",
  issue = null,
  tagline = null,
}: SiteHeaderProps) {
  return (
    <header className="lp-masthead">
      <div className="lp-wrap">
        <div className="lp-masthead__inner">
          {issue && <p className="lp-masthead__issue">{issue}</p>}
          <a className="lp-masthead__wordmark" href={homeHref} aria-label="Slotly, back to top">
            Slotly
          </a>
          {tagline && <p className="lp-masthead__tagline">{tagline}</p>}
          <nav className="lp-masthead__nav" aria-label="Page sections">
            {nav.map((link) => (
              <a className="lp-masthead__link" href={link.href} key={link.href}>
                {link.label}
              </a>
            ))}
            <Link className="lp-btn lp-masthead__cta" to="/app">
              Open the planner
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}
