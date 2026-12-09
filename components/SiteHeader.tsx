import Link from "next/link";
import { ViewTransition, type ReactNode } from "react";
import { t } from "@/lib/strings";
import { Logo } from "./Logo";
import { back } from "./PageTransition";
import { ThemeToggle } from "./ThemeToggle";

/**
 * The bar at the top of every page. The landing page passes its own links;
 * everywhere else it leads back to the levels and to how the site works.
 * It keeps its place while a page changes under it.
 */
export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <ViewTransition name="site-header">
      <header className="dq-header">
        <Logo />
        <nav className="dq-header__links">
          {children ?? (
            <>
              <Link href="/#levels" transitionTypes={back}>
                {t.landing.footLevels}
              </Link>
              <Link href="/#how" transitionTypes={back}>
                {t.landing.nav.how}
              </Link>
            </>
          )}
          <ThemeToggle />
        </nav>
      </header>
    </ViewTransition>
  );
}

/** The foot of every page as a two-by-two grid: the logo over one line about the site, and the links over who made it. */
export function SiteFooter() {
  return (
    <div className="dq-wrap">
      <footer className="dq-footer">
        <Logo />
        <p className="dq-footer__about">{t.footer.about}</p>
        <nav>
          <Link href="/#levels">{t.landing.footLevels}</Link>
          <Link href="/#how">{t.landing.nav.how}</Link>
          <Link href="/#faq">{t.landing.nav.faq}</Link>
        </nav>
        <div className="dq-credits">
          <p>{t.credits.label}</p>
          <ul>
            {t.credits.people.map((p) => (
              <li key={p.site}>
                <a href={`https://${p.site}`} target="_blank" rel="noopener" aria-label={`${p.name}, ${t.credits.opens}`}>
                  {p.name}
                  <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                    <path d="M4.5 11.5l7-7M6 4.5h5.5V10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </footer>
    </div>
  );
}
