import Link from "next/link";
import { Fragment, ViewTransition, type ReactNode } from "react";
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

/** The foot of every page, centred: the logo, the three places a student may want next, and a line that says who made the site. */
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
        <p className="dq-credits">
          {t.credits.label}{" "}
          {t.credits.people.map((p, i) => (
            <Fragment key={p.site}>
              {i > 0 ? ` ${t.credits.and} ` : null}
              <a href={`https://${p.site}`} target="_blank" rel="noopener" aria-label={`${p.name}, ${t.credits.opens}`}>
                {p.name}
                <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true">
                  <path d="M4.5 11.5l7-7M6 4.5h5.5V10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            </Fragment>
          ))}
        </p>
      </footer>
    </div>
  );
}
