"use client";

import Link from "next/link";
import { useState } from "react";
import {
  atlasHeight,
  atlasPoint,
  atlasWidth,
  indiaOutline,
} from "@/lib/atlas-geometry";
import { href, nameIn, translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";
import type { MediaMetadata } from "@/server/data/catalogue";
import { MediaPhoto } from "@/components/public/discovery-ui";

const places = [
  {
    slug: "jaipur",
    name: "Jaipur",
    lat: 26.9124,
    lon: 75.7873,
    text: [
      "Clay, cobalt glaze and repeating impressions.",
      "मिट्टी, नीली ग्लेज़ और दोहराई जाने वाली छपाई।",
    ],
  },
  {
    slug: "prayagraj",
    name: "Prayagraj",
    lat: 25.4358,
    lon: 81.8463,
    text: [
      "Cotton, carved wood and hammered brass.",
      "सूती कपड़ा, नक्काशीदार लकड़ी और हथौड़े की छाप वाला पीतल।",
    ],
  },
] as const;

export function CraftAtlas({
  locale,
  regions,
}: {
  locale: Locale;
  regions: {
    slug: string;
    name: string;
    feature?: { slug: string; title: string; media?: MediaMetadata };
  }[];
}) {
  const t = translate(locale);
  const visible = places.filter((place) =>
    regions.some((region) => region.slug === place.slug),
  );
  const [selection, setSelection] = useState<string>(visible[0]?.slug ?? "");
  const place = visible.find((item) => item.slug === selection);
  const feature = regions.find((item) => item.slug === selection)?.feature;
  return (
    <div className="atlas-interactive">
      <figure className="atlas-map">
        <div className="atlas-map-face">
          <svg viewBox={`0 0 ${atlasWidth} ${atlasHeight}`} aria-hidden="true">
            <defs>
              <pattern
                id="atlas-grid"
                width="75"
                height="83.5"
                patternUnits="userSpaceOnUse"
                x="24"
                y="22"
              >
                <path
                  d="M75 0H0V83.5"
                  fill="none"
                  stroke="#887b6654"
                  strokeDasharray="2 4"
                />
              </pattern>
            </defs>
            <rect
              width={atlasWidth}
              height={atlasHeight}
              fill="url(#atlas-grid)"
            />
            <path
              d={indiaOutline}
              fill="#ddccac"
              stroke="#8f7b5d"
              strokeWidth="1.35"
            />
            <path
              d="M455 91 455 51 449 63 M455 51 461 63"
              fill="none"
              stroke="#74614a"
              strokeWidth="1.45"
            />
            <text x="455" y="42" textAnchor="middle" className="atlas-north">
              N
            </text>
          </svg>
          {visible.map(({ slug, name, lon, lat }) => {
            const point = atlasPoint(lon, lat);
            return (
              <button
                type="button"
                key={slug}
                className="atlas-pin"
                data-align={slug === "jaipur" ? "before" : "after"}
                style={{
                  left: (point.x / atlasWidth) * 100 + "%",
                  top: (point.y / atlasHeight) * 100 + "%",
                }}
                aria-pressed={selection === slug}
                onClick={() => setSelection(slug)}
              >
                <i aria-hidden="true" />
                <span>{nameIn(locale, name)}</span>
              </button>
            );
          })}
        </div>
        <figcaption>
          {t(
            "City locations · Made with Natural Earth",
            "शहरों की स्थिति · Natural Earth से",
          )}
        </figcaption>
      </figure>
      <div className="atlas-region-card">
        {place && (
          <div className="atlas-selection" key={place.slug} aria-live="polite">
            <h3>{nameIn(locale, place.name)}</h3>
            <p>{place.text[locale === "hi" ? 1 : 0]}</p>
            <p className="atlas-coordinates">
              {place.lat.toFixed(4)}° N · {place.lon.toFixed(4)}° E
            </p>
            <Link
              className="editorial-link"
              href={href("/shop", { region: place.slug })}
            >
              {t("See artwork from this region", "इस क्षेत्र की कृतियाँ देखें")}{" "}
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        )}
        {feature && (
          <Link className="atlas-feature" href={"/explore/" + feature.slug}>
            {feature.media && (
              <MediaPhoto media={feature.media} locale={locale} missing="" />
            )}
            <span>
              {t("Read", "पढ़ें")} · {nameIn(locale, feature.title)}
            </span>
          </Link>
        )}
        <ul
          className="atlas-links"
          aria-label={t("Shop by region", "क्षेत्र के अनुसार खरीदें")}
        >
          {regions.map(({ slug, name }) => (
            <li key={slug}>
              <Link href={href("/shop", { region: slug })}>
                {nameIn(locale, name)}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
