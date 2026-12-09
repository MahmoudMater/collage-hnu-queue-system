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

/** The foot of every page: the logo, the three places a student may want next, and who made the site. */
export function SiteFooter() {
  return (
    <div className="dq-wrap">
      <footer className="dq-footer">
        <Logo />
        <nav>
          <Link href="/#levels">{t.landing.footLevels}</Link>
          <Link href="/#how">{t.landing.nav.how}</Link>
          <Link href="/#faq">{t.landing.nav.faq}</Link>
        </nav>
        <div className="dq-credits">
          <p className="dq-credits__label">{t.credits.label}</p>
          <ul className="dq-credits__list">
            {t.credits.people.map((p) => (
              <li key={p.site}>
                <a className="dq-credit" href={`https://${p.site}`} target="_blank" rel="noopener" aria-label={`${p.name}, ${t.credits.opens}`}>
                  <span className="dq-credit__mark" aria-hidden="true">
                    {p.initials}
                  </span>
                  <span className="dq-credit__who">
                    <b>{p.name}</b>
                    <span>{p.site}</span>
                  </span>
                  <svg className="dq-credit__go" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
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
