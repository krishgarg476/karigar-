import Link from "next/link";
import { staffCollections, inCollection } from "@/lib/collections";
import { label, translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";
import type { Catalogue } from "@/server/data/catalogue";
import { MediaPhoto } from "./discovery-ui";

export function CollectionShelves({
  catalogue,
  locale,
  selected = "",
  compact = false,
}: {
  catalogue: Catalogue;
  locale: Locale;
  selected?: string;
  compact?: boolean;
}) {
  const t = translate(locale);
  const available = staffCollections.filter((collection) =>
    catalogue.listings.some((item) => inCollection(item, collection)),
  );
  return (
    <nav
      className={
        compact ? "collection-rail collection-rail-compact" : "collection-rail"
      }
      aria-label={t("Curated collections", "चुने हुए संग्रह")}
    >
      {selected && (
        <Link className="editorial-link" href="/shop">
          {t("All collections", "सभी संग्रह")}
        </Link>
      )}
      {available.map((collection) => {
        const item =
          catalogue.listings.find((row) => row.slug === collection.cover) ??
          catalogue.listings.find((row) => inCollection(row, collection));
        const media = catalogue.media.find(
          (image) => image.piece_slug === item?.piece_slug,
        );
        return (
          <Link
            key={collection.id}
            href={"/shop?collection=" + collection.id}
            className="curated-shelf"
            aria-current={selected === collection.id ? "page" : undefined}
          >
            {!compact && media && (
              <MediaPhoto media={media} locale={locale} missing="" thumbnail />
            )}
            <strong>{label(locale, collection.label)}</strong>
            {!compact && <span>{label(locale, collection.description)}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
