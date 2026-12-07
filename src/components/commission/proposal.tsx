import { proposalFields, type ProposalTerms } from "@/lib/commission";
import { priceText, translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";
import type { commissionDetail } from "@/server/data/commissions";
import { Confirm, Operation, Simulation } from "./controls";

type Detail = NonNullable<Awaited<ReturnType<typeof commissionDetail>>>;
const charges = [
  ["artwork", "Artwork price", "कृति की कीमत"],
  ["service", "Karigar services", "कारीगर सेवा"],
  ["shipping", "Simulated shipping", "अभ्यास भेजने का शुल्क"],
  ["total", "Simulated total", "कुल · अभ्यास"],
  ["advance", "Advance due", "अग्रिम"],
  [
    "materialsAdvance",
    "Maker materials advance (from advance)",
    "सामग्री का अग्रिम (अग्रिम में शामिल)",
  ],
  ["balance", "Balance after advance", "अग्रिम के बाद बाकी"],
] as const;

function ProposalSpec({
  terms,
  locale,
  buyerLanguage,
  forBuyer = false,
}: {
  terms: ProposalTerms;
  locale: Locale;
  buyerLanguage: Locale;
  forBuyer?: boolean;
}) {
  const t = translate(locale);
  return (
    <div className="commission-terms">
      <dl>
        {proposalFields.map(([key, en, hi]) => (
          <div key={key}>
            <dt>{t(en, hi)}</dt>
            <dd
              lang={
                forBuyer && terms.buyerText ? buyerLanguage : terms.language
              }
            >
              {forBuyer && terms.buyerText ? terms.buyerText[key] : terms[key]}
            </dd>
          </div>
        ))}
      </dl>
      {terms.buyerText && (
        <details className="commission-disclosure">
          <summary>
            {forBuyer
              ? t("Maker’s original terms", "कारीगर की मूल शर्तें")
              : t(
                  "Maker-confirmed buyer-language terms",
                  "खरीदार की भाषा में कारीगर की पुष्टि वाली शर्तें",
                )}
          </summary>
          <dl>
            {proposalFields.map(([key, en, hi]) => (
              <div key={key}>
                <dt>{t(en, hi)}</dt>
                <dd lang={forBuyer ? terms.language : buyerLanguage}>
                  {forBuyer ? terms[key] : terms.buyerText?.[key]}
                </dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      <p>
        {terms.references.length
          ? t(
              "Reviewed references in this proposal",
              "इस प्रस्ताव के समीक्षित संदर्भ",
            ) +
            " · " +
            terms.references.length
          : t(
              "No reference images accompany this proposal.",
              "इस प्रस्ताव के साथ संदर्भ चित्र नहीं हैं।",
            )}
      </p>
      <dl className="commerce-price">
        {charges.map(([key, en, hi]) => (
          <div
            key={key}
            className={key === "total" ? "commerce-total" : undefined}
          >
            <dt>{t(en, hi)}</dt>
            <dd>{priceText(locale, terms[key])}</dd>
          </div>
        ))}
      </dl>
      <p className="results-note">
        {t(
          "Any physical reference fee is a separate service. All amounts on this card are simulated.",
          "भौतिक संदर्भ शुल्क अलग सेवा है। इस कार्ड की सभी रकम अभ्यास हैं।",
        )}
      </p>
    </div>
  );
}

export function ProposalPanel({
  data,
  locale,
}: {
  data: Detail;
  locale: Locale;
}) {
  const { project, assets, draft, proposals, approvals, messages } = data;
  const t = translate(locale);
  const maker = project.access === "artisan",
    buyer = project.access === "buyer";
  const ready =
    (!assets.length || project.references_reviewed_at) &&
    !messages.some((item) => item.needs_review || item.concern);
  const current = proposals[0];
  const confirmed = approvals.filter(
    (entry) => entry.version === current?.version,
  );
  const active = project.status === "interested" && !project.paid_version;
  const eligible = active && ready && !project.proposal_stale;
  return (
    <section
      className="commission-proposals"
      id="proposals"
      aria-labelledby="proposal-heading"
    >
      <h2 id="proposal-heading">
        {t("Proposal & approvals", "प्रस्ताव और मंज़ूरी")}
      </h2>
      {!ready && (
        <p className="commerce-feedback">
          {t(
            "Proposal actions wait for maker reference review and confirmed translations.",
            "प्रस्ताव के लिए कारीगर द्वारा संदर्भ समीक्षा और अनुवाद पुष्टि बाकी है।",
          )}
        </p>
      )}
      {project.proposal_stale && (
        <p className="commerce-feedback">
          {t(
            "A revision was requested. The previous version can be viewed in history.",
            "संशोधन माँगा गया है। पिछला संस्करण इतिहास में देखें।",
          )}
        </p>
      )}
      {!proposals.length && (
        <p>
          {t(
            "An issued proposal will appear here after the maker reviews the readback.",
            "कारीगर मसौदा देखेंगे, फिर जारी प्रस्ताव यहाँ दिखेगा।",
          )}
        </p>
      )}
      {proposals.map((item, index) => {
        const signed = approvals.filter(
          (entry) => entry.version === item.version,
        );
        return (
          <details
            key={item.version}
            className="commission-proposal-card"
            open={index === 0}
          >
            <summary>
              <span>
                {t("Review proposal", "प्रस्ताव देखें")} · V{item.version}
              </span>
              <strong>{priceText(locale, item.terms.total)}</strong>
            </summary>
            <ProposalSpec
              terms={item.terms}
              locale={locale}
              buyerLanguage={project.buyer_language}
              forBuyer={buyer}
            />
            <p className="results-note">
              {t("Maker reviewed readback in", "कारीगर ने इस भाषा में समीक्षा की")}{" "}
              · {item.readback_language === "hi" ? "हिन्दी" : "English"}
            </p>
            {signed.length ? (
              <ul>
                {signed.map((entry) => (
                  <li key={entry.party}>
                    {entry.party === "buyer"
                      ? t("Buyer approved", "खरीदार ने मंज़ूर किया")
                      : t("Maker approved", "कारीगर ने मंज़ूर किया")}{" "}
                    · V{item.version} ·{" "}
                    {entry.language === "hi" ? "हिन्दी" : "English"} ·{" "}
                    <time dateTime={entry.accepted_at.toISOString()}>
                      {entry.accepted_at.toLocaleString(
                        locale === "hi" ? "hi-IN" : "en-IN",
                        { timeZone: "Asia/Kolkata" },
                      )}{" "}
                      IST
                    </time>
                  </li>
                ))}
              </ul>
            ) : (
              <p>
                {t(
                  "Waiting for separate buyer and maker approvals.",
                  "खरीदार और कारीगर की अलग मंज़ूरी बाकी है।",
                )}
              </p>
            )}
            {index === 0 &&
              eligible &&
              (maker || buyer) &&
              !signed.some((entry) => entry.party === project.access) && (
                <Operation
                  id={project.id}
                  type="approve"
                  locale={locale}
                  label={t("Approve this version", "इस संस्करण को मंज़ूर करें")}
                >
                  <input type="hidden" name="version" value={item.version} />
                  <Confirm>
                    {t(
                      "I approve the complete terms shown for",
                      "मैं इन सभी शर्तों को मंज़ूर करता/करती हूँ",
                    )}{" "}
                    V{item.version}.
                  </Confirm>
                </Operation>
              )}
            {index === 0 && active && !project.proposal_stale && buyer && (
              <details className="commission-disclosure">
                <summary>
                  {t("Request a revision in chat", "बातचीत में संशोधन माँगें")}
                </summary>
                <Operation
                  id={project.id}
                  type="revision"
                  locale={locale}
                  label={t("Send revision request", "संशोधन अनुरोध भेजें")}
                  quiet
                >
                  <input type="hidden" name="version" value={item.version} />
                  <label className="editorial-field">
                    {t("Requested change", "माँगा गया बदलाव")}
                    <textarea name="note" maxLength={1200} required />
                  </label>
                </Operation>
              </details>
            )}
            {index === 0 && eligible && buyer && confirmed.length === 2 && (
              <Operation
                id={project.id}
                type="advance"
                locale={locale}
                label={t("Simulate advance payment", "अग्रिम का अभ्यास भुगतान करें")}
              >
                <input type="hidden" name="version" value={item.version} />
                <Confirm>
                  {t(
                    "I accept the advance for this approved proposal.",
                    "मैं इस मंज़ूर प्रस्ताव का अग्रिम स्वीकार करता/करती हूँ।",
                  )}
                </Confirm>
                <Simulation
                  locale={locale}
                  good={t("Successful advance", "सफल अग्रिम")}
                  bad={t("Declined advance", "अस्वीकृत अग्रिम")}
                />
              </Operation>
            )}
            {project.paid_version === item.version && (
              <p className="commerce-feedback">
                {t(
                  "Advance recorded against this exact version.",
                  "अग्रिम इसी संस्करण पर दर्ज है।",
                )}
              </p>
            )}
          </details>
        );
      })}
      {maker && active && ready && (
        <>
          {draft && (
            <div className="commission-proposal-card">
              <h3>
                {t(
                  "Maker readback · private draft",
                  "कारीगर की समीक्षा · निजी मसौदा",
                )}
              </h3>
              <p>
                {t(
                  "Review the exact terms below in your preferred language. Use the draft form to correct any wording or amount before issuing it.",
                  "नीचे अपनी पसंदीदा भाषा में शर्तें देखें। प्रस्ताव जारी करने से पहले मसौदे में शब्द या रकम सुधारें।",
                )}
              </p>
              <ProposalSpec
                terms={draft.terms}
                locale={locale}
                buyerLanguage={project.buyer_language}
              />
              <Operation
                id={project.id}
                type="issue"
                locale={locale}
                label={t("Issue reviewed proposal", "समीक्षित प्रस्ताव जारी करें")}
              >
                <input type="hidden" name="edit" value={draft.edit} />
                <Confirm>
                  {t(
                    "I reviewed this readback and confirm these are my proposal terms.",
                    "मैंने मसौदा पढ़ लिया है और ये मेरी प्रस्ताव शर्तें हैं।",
                  )}
                </Confirm>
              </Operation>
            </div>
          )}
          <details className="commission-disclosure" open={!draft}>
            <summary>
              {draft
                ? t("Correct the draft", "मसौदा सुधारें")
                : t("Draft a proposal", "प्रस्ताव का मसौदा बनाएँ")}
            </summary>
            <Operation
              id={project.id}
              type="draft"
              locale={locale}
              label={t("Save draft for readback", "समीक्षा के लिए मसौदा सहेजें")}
            >
              <input type="hidden" name="edit" value={draft?.edit ?? 0} />
              <input
                type="hidden"
                name="language"
                value={project.maker_language}
              />
              <p>
                {t(
                  "Write the terms in your preferred language",
                  "अपनी पसंदीदा भाषा में लिखें",
                )}{" "}
                · {project.maker_language === "hi" ? "हिन्दी" : "English"}
              </p>
              {proposalFields.map(([key, en, hi]) => (
                <label key={key} className="editorial-field">
                  {t(en, hi)}
                  <textarea
                    name={key}
                    maxLength={1200}
                    defaultValue={(draft?.terms ?? current?.terms)?.[key]}
                    required
                  />
                </label>
              ))}
              {project.maker_language !== project.buyer_language && (
                <fieldset>
                  <legend>
                    {t(
                      "Confirm wording for the buyer",
                      "खरीदार के लिए शब्दों की पुष्टि करें",
                    )}{" "}
                    · {project.buyer_language === "hi" ? "हिन्दी" : "English"}
                  </legend>
                  {proposalFields.map(([key, en, hi]) => (
                    <label key={key} className="editorial-field">
                      {t(en, hi)} · {t("buyer language", "खरीदार की भाषा")}
                      <textarea
                        name={"buyer-" + key}
                        maxLength={1200}
                        defaultValue={
                          (draft?.terms ?? current?.terms)?.buyerText?.[key]
                        }
                        required
                      />
                    </label>
                  ))}
                </fieldset>
              )}
              <div className="commission-pair">
                {charges
                  .filter(([key]) => key !== "total" && key !== "balance")
                  .map(([key, en, hi]) => (
                    <label key={key} className="editorial-field">
                      {t(en, hi)} (₹)
                      <input
                        name={key}
                        type="number"
                        min="0"
                        max="1000000"
                        step=".01"
                        defaultValue={
                          ((draft?.terms ?? current?.terms)?.[key] ?? 0) / 100
                        }
                        required
                      />
                    </label>
                  ))}
              </div>
            </Operation>
          </details>
        </>
      )}
    </section>
  );
}
