import Link from "next/link";
import { copy } from "@/lib/i18n";
import { primarySections } from "@/lib/routes";
import { getLocale } from "@/server/i18n/preference";

export default async function Home() {
  const { home, sections } = copy[await getLocale()];

  return (
    <>
      <section className="site-width home-hero" aria-labelledby="home-title">
        <div className="hero-copy">
          <h1 id="home-title">{home.title}</h1>
          <p>{home.description}</p>
          <div className="hero-actions">
            <Link className="button-link" href="/explore">
              {home.explore}
            </Link>
            <Link className="button-link button-link-outline" href="/shop">
              {home.shop}
            </Link>
          </div>
        </div>
        <div className="hero-textile" aria-hidden="true">
          <span />
        </div>
      </section>
      <nav className="site-width discovery-index" aria-label={home.browse}>
        <ul>
          {primarySections.map((section) => (
            <li key={section}>
              <Link href={`/${section}`}>
                <span className="section-title">
                  {sections[section].title} <span aria-hidden="true">↗</span>
                </span>
                <p>{sections[section].description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
