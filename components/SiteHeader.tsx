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

/** The foot of every page in three columns: what the site is, where a student may go next, and who made it; a base line under them. */
export function SiteFooter() {
  return (
    <div className="dq-wrap">
      <footer className="dq-footer">
        <div className="dq-footer__brand">
          <Logo />
          <p>{t.footer.tagline}</p>
        </div>
        <nav className="dq-footer__col" aria-label={t.footer.explore}>
          <p className="dq-footer__title">{t.footer.explore}</p>
          <Link href="/#levels">{t.landing.footLevels}</Link>
          <Link href="/#how">{t.landing.nav.how}</Link>
          <Link href="/#faq">{t.landing.nav.faq}</Link>
        </nav>
        <div className="dq-footer__col">
          <p className="dq-footer__title">{t.credits.label}</p>
          <ul className="dq-credits">
            {t.credits.people.map((p) => (
              <li key={p.site}>
                <a className="dq-credit" href={`https://${p.site}`} target="_blank" rel="noopener" aria-label={`${p.name}, ${t.credits.opens}`}>
                  <span className="dq-credit__mark" aria-hidden="true">
                    {p.initials}
                  </span>
                  {p.name}
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                    <path d="M4.5 11.5l7-7M6 4.5h5.5V10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="dq-footer__base">
          <p>{t.landing.note}</p>
          <a href="#">
            {t.footer.top}
            <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        </div>
      </footer>
    </div>
  );
}
