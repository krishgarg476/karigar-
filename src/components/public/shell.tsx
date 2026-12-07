import Link from "next/link";
import type { ReactNode } from "react";
import { setLocale } from "@/app/actions/locale";
import { copy, localeLabels, locales, type Locale } from "@/lib/i18n";
import { primarySections, supportSections } from "@/lib/routes";
import { PrimaryNav } from "./primary-nav";
import { BlockMark, LoomThread } from "@/components/creative/loom-motifs";
import { translate } from "@/lib/discovery";

export function PublicShell({
  locale,
  children,
  accountPath = "/sign-in",
}: {
  locale: Locale;
  children: ReactNode;
  accountPath?: string;
}) {
  const content = copy[locale];
  const t = translate(locale);
  const links = primarySections.map((section) => ({
    href: `/${section}`,
    label: content.sections[section].title,
  }));

  return (
    <div className="site">
      <a className="skip-link" href="#main-content">
        {content.skip}
      </a>
      <header className="site-header">
        <div className="site-width header-inner">
          <Link className="wordmark" href="/" aria-label={content.homeLink}>
            <BlockMark className="wordmark-mark" />
            <span lang="en">KARIGAR</span>
          </Link>
          <PrimaryNav label={content.primaryNavigation} links={links} />
          <div className="utility-nav">
            <Link href="/search">{content.sections.search.title}</Link>
            <Link href={accountPath}>{content.account}</Link>
            <form action={setLocale}>
              <fieldset className="locale-options">
                <legend className="sr-only">{content.language}</legend>
                {locales.map((option) => (
                  <button
                    key={option}
                    name="locale"
                    value={option}
                    lang={option}
                    aria-pressed={option === locale}
                  >
                    {localeLabels[option]}
                  </button>
                ))}
              </fieldset>
            </form>
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>
        {children}
      </main>
      <footer className="site-footer">
        <div className="site-width footer-inner">
          <div className="footer-identity">
            <LoomThread />
            <span className="wordmark" lang="en">
              <BlockMark className="wordmark-mark" />
              KARIGAR
            </span>
            <p>
              {t(
                "A journal and collection of handmade work.",
                "हाथ की कृतियों की पत्रिका और संग्रह।",
              )}
            </p>
            <p className="demo-label">{content.demo}</p>
          </div>
          <nav aria-label={content.supportNavigation}>
            <ul>
              <li>
                <Link href="/landing">{t("Our Story", "हमारी कहानी")}</Link>
              </li>
              {supportSections.map((section) => (
                <li key={section}>
                  <Link href={`/${section}`}>
                    {content.sections[section].title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </footer>
    </div>
  );
}
