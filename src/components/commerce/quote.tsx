import { priceText, translate } from "@/lib/discovery";
import type { Quote, Specification } from "@/lib/commerce";
import type { Locale } from "@/lib/i18n";

export function PriceBreakdown({
  quote,
  locale,
}: {
  quote: Quote;
  locale: Locale;
}) {
  const t = translate(locale);
  const rows = [
    [t("Artwork", "कृति"), quote.artwork],
    [t("Karigar service", "कारीगर सेवा"), quote.service],
    [t("Simulated delivery", "अभ्यास डिलीवरी"), quote.shipping],
    [t("Tax in this simulation", "इस अभ्यास में कर"), quote.tax],
  ] as const;
  return (
    <dl className="commerce-price">
      {rows.map(([name, amount]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{priceText(locale, amount)}</dd>
        </div>
      ))}
      <div className="commerce-total">
        <dt>{t("Simulated total", "कुल · अभ्यास")}</dt>
        <dd>{priceText(locale, quote.total)}</dd>
      </div>
    </dl>
  );
}

export function Specifications({
  specification,
  locale,
  requestedDate,
}: {
  specification: Specification;
  locale: Locale;
  requestedDate: string | null;
}) {
  const t = translate(locale);
  return (
    <dl className="commerce-specs">
      {specification.specifications.map((item) => (
        <div key={item.group}>
          <dt>{locale === "hi" ? item.groupHi : item.group}</dt>
          <dd>{locale === "hi" ? item.valueHi : item.value}</dd>
        </div>
      ))}
      <div>
        <dt>{t("Estimated making time", "बनाने का अनुमानित समय")}</dt>
        <dd>
          {specification.days}–{specification.days + 3}{" "}
          {t("days after payment", "दिन, भुगतान के बाद")}
        </dd>
      </div>
      <div>
        <dt>{t("Estimated dispatch", "भेजने का अनुमान")}</dt>
        <dd>
          {specification.days + 1}–{specification.days + 6}{" "}
          {t("days after payment", "दिन, भुगतान के बाद")}
        </dd>
      </div>
      {requestedDate && (
        <div>
          <dt>
            {t(
              "Requested completion · unconfirmed",
              "माँगी गई तारीख · पुष्टि बाकी",
            )}
          </dt>
          <dd>{requestedDate}</dd>
        </div>
      )}
    </dl>
  );
}
