"use client";

import { useState } from "react";
import { charges, configuration, type OptionRules } from "@/lib/commerce";
import { priceText, translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";
import { PriceBreakdown } from "./quote";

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
  const [selected, setSelected] = useState(() =>
    Object.fromEntries(
      rules.groups.map((group) => [group.id, group.options[0].id]),
    ),
  );
  const spec = configuration(rules, selected);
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
                {option.minor > 0 && (
                  <small>+{priceText(locale, option.minor)}</small>
                )}
              </span>
            </label>
          ))}
        </fieldset>
      ))}
      {listing === "fluted-planter" && (
        <div
          className="commerce-sample"
          data-size={selected.size}
          data-finish={selected.finish}
          aria-hidden="true"
        >
          <span>{t("Size and finish study", "आकार और सतह का नमूना")}</span>
          <i />
        </div>
      )}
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
              "The maker hasn’t approved this size and finish together.",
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
