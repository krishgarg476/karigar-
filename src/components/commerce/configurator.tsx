"use client";

import { useState } from "react";
import {
  charges,
  configuration,
  optionCombinations,
  type OptionRules,
} from "@/lib/commerce";
import { priceText, translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";
import { PriceBreakdown } from "./quote";
import { ObjectPreview } from "@/components/creative/model-preview";
import { ArtworkPlacement } from "@/components/creative/artwork-placement";
import { placementModel } from "@/lib/artwork-ar";

export function Configurator({
  rules,
  base,
  locale,
  action,
  listing,
}: {
  rules: OptionRules;
  base: number;
  locale: Locale;
  action: string;
  listing: string;
}) {
  const t = translate(locale);
  const [selected, setSelected] = useState(
    () =>
      optionCombinations(rules).find((choice) =>
        configuration(rules, choice),
      ) ?? {},
  );
  const spec = configuration(rules, selected);
  const size = rules.groups
    .find(({ id }) => id === "size")
    ?.options.find(({ id }) => id === selected.size);
  const dimensions = size?.label.match(
    /(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)\s*cm/i,
  );
  const canPreview =
    listing === "fluted-planter" &&
    Boolean(dimensions) &&
    rules.groups.every((group) => ["size", "finish"].includes(group.id)) &&
    ["natural", "burnished"].includes(selected.finish);
  const placement =
    spec && canPreview
      ? placementModel(listing, size?.label, selected.finish === "burnished")
      : undefined;
  return (
    <form className="commerce-configurator" action={action} method="get">
      <input type="hidden" name="stage" value="review" />
      {rules.groups.map((group) => (
        <fieldset key={group.id} className="commerce-choice">
          <legend>{locale === "hi" ? group.hi : group.label}</legend>
          {group.options.map((option) => (
            <label key={option.id}>
              <input
                type="radio"
                name={"choice-" + group.id}
                value={option.id}
                checked={selected[group.id] === option.id}
                onChange={() =>
                  setSelected({ ...selected, [group.id]: option.id })
                }
              />
              <span>
                {locale === "hi" ? option.hi : option.label}
                {option.minor !== 0 && (
                  <small>
                    {option.minor > 0 ? "+" : ""}
                    {priceText(locale, option.minor)}
                  </small>
                )}
              </span>
            </label>
          ))}
        </fieldset>
      ))}
      {spec && canPreview && (
        <ObjectPreview
          model="fluted-planter"
          locale={locale}
          dimensions={locale === "hi" ? size?.hi : size?.label}
          options={{
            diameter: dimensions ? Number(dimensions[1]) : undefined,
            height: dimensions ? Number(dimensions[2]) : undefined,
            burnished: selected.finish === "burnished",
          }}
        />
      )}
      {placement && <ArtworkPlacement model={placement} locale={locale} />}
      <label className="editorial-field">
        {t("Requested completion date (optional)", "माँगी गई तारीख (वैकल्पिक)")}
        <input type="date" name="requested-date" />
      </label>
      <div aria-live="polite">
        {spec ? (
          <>
            <p>
              {t("Making estimate", "बनाने का अनुमान")} · {spec.days}–
              {spec.days + 3} {t("days", "दिन")}
            </p>
            <PriceBreakdown
              quote={charges("made_for_you", base + spec.extra)}
              locale={locale}
            />
          </>
        ) : (
          <p className="commerce-feedback">
            {t(
              "The maker hasn’t approved this combination of choices.",
              "कारीगर ने आकार और सतह का यह मेल मंज़ूर नहीं किया है।",
            )}
          </p>
        )}
      </div>
      <button type="submit" disabled={!spec} className="button-link">
        {t("Review configuration", "चुने विकल्पों की समीक्षा करें")}
      </button>
    </form>
  );
}
