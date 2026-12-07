import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  dictionaryLabel,
  href,
  label,
  nameIn,
  offerTypes,
  originLabels,
  priceText,
  translate,
} from "@/lib/discovery";
import {
  catalogueThumbnail,
  type EditorialImage,
} from "@/lib/editorial-assets";
import type { Locale } from "@/lib/i18n";
import type {
  Catalogue,
  Listing,
  Maker,
  MediaMetadata,
  Story,
} from "@/server/data/catalogue";

export function Intro({
  eyebrow,
  title,
  children,
}: {
  eyebrow?: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="editorial-intro">
      {eyebrow && <p className="editorial-kicker">{eyebrow}</p>}
      <h1>{title}</h1>
      {children && <div className="intro-copy">{children}</div>}
    </header>
  );
}

export function TextLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  return (
    <Link className="editorial-link" href={to}>
      {children}
      <span aria-hidden="true"> ↗</span>
    </Link>
  );
}

export function StaticPhoto({
  image,
  locale,
  eager = false,
}: {
  image: EditorialImage;
  locale: Locale;
  eager?: boolean;
}) {
  return (
    <Image
      src={image.src}
      alt={locale === "hi" ? image.altHi : image.alt}
      width={image.width}
      height={image.height}
      className="editorial-photo"
      unoptimized
      loading={eager ? "eager" : "lazy"}
    />
  );
}

export function MediaPhoto({
  media,
  locale,
  missing,
  eager = false,
  thumbnail = false,
}: {
  media?: MediaMetadata;
  locale: Locale;
  missing: string;
  eager?: boolean;
  thumbnail?: boolean;
}) {
  if (!media)
    return (
      <div className="photo-placeholder">
        <span>{missing}</span>
      </div>
    );
  const variant = thumbnail ? catalogueThumbnail(media.asset_path) : undefined;
  return (
    <Image
      src={variant?.src ?? media.asset_path ?? "/api/media/" + media.slug}
      alt={locale === "hi" ? (media.alt_hi ?? media.alt) : media.alt}
      width={variant?.width ?? media.width ?? 960}
      height={variant?.height ?? media.height ?? 720}
      className="editorial-photo"
      unoptimized
      loading={eager ? "eager" : "lazy"}
    />
  );
}

export function Caption({
  locale,
  media,
}: {
  locale: Locale;
  media?: MediaMetadata;
}) {
  const t = translate(locale);
  if (!media) return null;
  const caption =
    locale === "hi" ? (media.caption_hi ?? media.caption) : media.caption;
  const suppliedCredit = caption?.match(
    /^(?:DEMO · |डेमो · )?(?:Image credit: |तस्वीर का श्रेय: )(.+)$/u,
  )?.[1];
  return (
    <figcaption>
      {suppliedCredit
        ? t("Image credit: ", "तस्वीर का श्रेय: ") + suppliedCredit
        : media.slug === "bowl-shape-reference"
          ? t(
              "Illustration of bowl profiles. The offer describes a single fictional bowl.",
              "कटोरों के आकार का चित्रण। इस पेशकश में एक काल्पनिक कटोरा है।",
            )
          : media.illustrative
            ? t("Illustration", "उदाहरण चित्र")
            : caption}
    </figcaption>
  );
}

export function ListingCard({
  item,
  catalogue,
  locale,
  shared = false,
}: {
  item: Listing;
  catalogue: Catalogue;
  locale: Locale;
  shared?: boolean;
}) {
  const t = translate(locale);
  const media = catalogue.media.find(
    (asset) => asset.piece_slug === item.piece_slug,
  );
  const alternate = catalogue.media.find(
    (asset) => asset.slug === "showcase-zz-detail-" + item.piece_slug,
  );
  const CardLink = shared ? "a" : Link;
  return (
    <article className="listing-card">
      <CardLink className="discovery-card-link" href={"/shop/" + item.slug}>
        <figure
          className="listing-photo media-hover"
          data-original-frame={Boolean(catalogueThumbnail(media?.asset_path))}
          style={
            shared && media
              ? { viewTransitionName: "artwork-" + item.slug }
              : undefined
          }
        >
          {media ? (
            <MediaPhoto media={media} locale={locale} missing="" thumbnail />
          ) : (
            <div
              className="photo-placeholder material-placeholder"
              data-material={item.material.toLowerCase()}
            >
              <strong>{nameIn(locale, item.material)}</strong>
              <span>{t("Illustration pending", "चित्र आना बाकी है")}</span>
            </div>
          )}
          {alternate && (
            <div className="listing-alternate" aria-hidden="true">
              <MediaPhoto media={alternate} locale={locale} missing="" />
            </div>
          )}
        </figure>
        <p className="editorial-kicker">
          {label(locale, offerTypes[item.type].title)}
        </p>
        <h3>{nameIn(locale, item.title)}</h3>
        <p className="card-summary">{nameIn(locale, item.maker)}</p>
        <p className="listing-price">{priceText(locale, item.price_minor)}</p>
      </CardLink>
    </article>
  );
}

export function ListingGrid({
  listings,
  catalogue,
  locale,
  shared = false,
}: {
  listings: Listing[];
  catalogue: Catalogue;
  locale: Locale;
  shared?: boolean;
}) {
  if (!listings.length)
    return (
      <p className="editorial-empty">
        {translate(locale)(
          "No pieces match these choices.",
          "इन विकल्पों से मेल खाती कोई कृति नहीं मिली।",
        )}
      </p>
    );
  return (
    <div className="listing-grid">
      {listings.map((item) => (
        <ListingCard
          key={item.slug}
          item={item}
          catalogue={catalogue}
          locale={locale}
          shared={shared}
        />
      ))}
    </div>
  );
}

export function StoryCard({
  story,
  catalogue,
  locale,
  compact = false,
}: {
  story: Story;
  catalogue: Catalogue;
  locale: Locale;
  compact?: boolean;
}) {
  const t = translate(locale);
  const media = catalogue.media.find(
    (image) => image.story_slug === story.slug,
  );
  return (
    <article
      className={compact ? "story-card story-card-compact" : "story-card"}
    >
      <a className="discovery-card-link" href={"/explore/" + story.slug}>
        {media && (
          <figure
            className="story-photo media-hover"
            style={{ viewTransitionName: "story-" + story.slug }}
          >
            <MediaPhoto media={media} locale={locale} missing="" />
            <Caption media={media} locale={locale} />
          </figure>
        )}
        <div className="story-card-text">
          <p className="editorial-kicker">
            {dictionaryLabel(locale, originLabels, story.origin)}
          </p>
          <h3>{nameIn(locale, story.title)}</h3>
          <p className="card-summary">
            {nameIn(locale, story.body).split("\n\n")[0]}
          </p>
          <span className="editorial-link">
            {t("Read story", "कहानी पढ़ें")} <span aria-hidden="true">↗</span>
          </span>
        </div>
      </a>
    </article>
  );
}

export function MakerCard({
  maker,
  catalogue,
  locale,
}: {
  maker: Maker;
  catalogue: Catalogue;
  locale: Locale;
}) {
  const t = translate(locale);
  const portrait = catalogue.media.find(
    (image) => image.maker_slug === maker.slug,
  );
  const artwork = catalogue.listings.find(
    (item) => item.maker_slug === maker.slug,
  );
  const story = catalogue.stories.find(
    (item) => item.maker_slug === maker.slug,
  );
  const media =
    portrait ??
    catalogue.media.find((image) =>
      artwork
        ? image.piece_slug === artwork.piece_slug
        : Boolean(story && image.story_slug === story.slug),
    );
  const crafts = maker.crafts
    .map((slug) => catalogue.crafts.find((craft) => craft.slug === slug)?.name)
    .filter((name): name is string => Boolean(name))
    .map((name) => nameIn(locale, name));
  return (
    <article className="maker-card">
      <Link className="discovery-card-link" href={"/makers/" + maker.slug}>
        <figure
          className="maker-photo media-hover"
          data-reference={Boolean(media?.width && media.width <= 400)}
        >
          <MediaPhoto
            media={media}
            locale={locale}
            missing={
              maker.partner
                ? crafts.join(" · ")
                : t("Story-only profile", "सिर्फ़ कहानी वाला प्रोफ़ाइल")
            }
          />
          <figcaption>
            {portrait
              ? t("Workshop illustration", "कार्यशाला का चित्र")
              : artwork
                ? t("From the maker’s work", "कारीगर की कृतियों से")
                : t("From the journal", "पत्रिका से")}
          </figcaption>
        </figure>
        <p className="editorial-kicker">
          {[nameIn(locale, maker.region), ...crafts].join(" · ")}
        </p>
        <h3>{nameIn(locale, maker.name)}</h3>
        <span className="editorial-link">
          {t("Visit profile", "प्रोफ़ाइल देखें")} <span aria-hidden="true">↗</span>
        </span>
      </Link>
    </article>
  );
}

export function CraftLinks({
  slugs,
  catalogue,
  locale,
  maker,
}: {
  slugs: string[];
  catalogue: Catalogue;
  locale: Locale;
  maker?: string;
}) {
  return (
    <>
      {slugs.map((slug) => {
        const craft = catalogue.crafts.find((entry) => entry.slug === slug);
        return craft ? (
          <Link key={slug} href={href("/shop", { craft: slug, maker })}>
            {nameIn(locale, craft.name)}
          </Link>
        ) : null;
      })}
    </>
  );
}

export function SelectFilter({
  name,
  title,
  value,
  choices,
  all,
}: {
  name: string;
  title: string;
  value: string;
  choices: ReadonlyArray<readonly [string, string]>;
  all: string;
}) {
  return (
    <div className="editorial-field">
      <label htmlFor={"filter-" + name}>{title}</label>
      <select id={"filter-" + name} name={name} defaultValue={value}>
        <option value="">{all}</option>
        {choices.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );
}
