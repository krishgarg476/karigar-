import { randomUUID } from "node:crypto";
import { notFound, redirect } from "next/navigation";
import { orderAction } from "@/app/actions/commerce";
import { PendingButton } from "@/components/commerce/pending-button";
import { PriceBreakdown, Specifications } from "@/components/commerce/quote";
import { statusLabel } from "@/components/commerce/status";
import { Intro, TextLink } from "@/components/public/discovery-ui";
import {
  nameIn,
  offerTypes,
  param,
  priceText,
  translate,
  type QueryProps,
} from "@/lib/discovery";
import { orderDetail } from "@/server/data/commerce";
import { supportQueue } from "@/server/data/operations";
import { workspacePaths } from "@/server/data/identity";
import { getLocale } from "@/server/i18n/preference";
import { getActor, getDatabase } from "@/server/runtime";

export default async function OrderPage({
  params,
  searchParams,
}: { params: Promise<{ id: string }> } & QueryProps) {
  const [{ id }, query, actor, locale] = await Promise.all([
    params,
    searchParams,
    getActor(),
    getLocale(),
  ]);
  if (!actor) redirect("/sign-in");
  const db = await getDatabase();
  const detail = await orderDetail(db, actor.id, id);
  if (!detail) notFound();
  const { record, quote, history, change, payout, rules } = detail;
  const support = (await supportQueue(db, actor.id)).filter(
    (item) => item.order_id === id,
  );
  const { state, kind, access } = record;
  const { payload, revision } = quote;
  const { specification } = payload;
  const t = translate(locale);
  const canPay =
    access === "buyer" && (state === "held" || state === "invited");
  const canRelease =
    access === "buyer" && ["held", "pending", "invited"].includes(state);
  const canRespond = access === "artisan" && state === "pending";
  const canAdvance =
    (kind === "store" ? access === "admin" : access === "artisan") &&
    ["paid", "preparing", "packed", "dispatched"].includes(state);
  const accepted = history.some((entry) => entry.event === "paid");
  const changeOpen =
    change && (change.state === "pending" || change.state === "offered");
  const date = (value: Date) =>
    new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: "Asia/Kolkata",
    }).format(value);
  const feedback = param(query, "feedback");

  return (
    <article
      className="site-width commerce-page commerce-order collection-page"
      data-order-updated={feedback === "saved"}
    >
      <TextLink to={workspacePaths[access] + "#commerce-orders"}>
        {t("Orders & requests", "ऑर्डर और अनुरोध")}
      </TextLink>
      {(access === "buyer" || access === "artisan") && (
        <TextLink to={"/order-messages/" + id}>
          {t("Order conversation", "ऑर्डर बातचीत")}
        </TextLink>
      )}
      {access !== "buyer" &&
        support.map((item) => (
          <TextLink key={item.id} to={"/cases/" + item.id}>
            {t("Help case", "सहायता मामला")} ·{" "}
            {item.id.slice(0, 8).toUpperCase()}
          </TextLink>
        ))}
      <Intro
        eyebrow={t("Order record", "अभ्यास · ऑर्डर रिकॉर्ड")}
        title={nameIn(locale, payload.title)}
      >
        <p>
          {statusLabel(locale, state)} · {id.slice(0, 8).toUpperCase()}
        </p>
        {record.until_at && (
          <p>
            {t("Window ends", "समय समाप्त होगा")} · {date(record.until_at)} IST
          </p>
        )}
      </Intro>
      {feedback && (
        <p
          role={feedback === "saved" ? "status" : "alert"}
          className="commerce-feedback"
        >
          {statusLabel(locale, feedback)}
        </p>
      )}
      {canPay && (
        <a className="button-link" href="#order-payment">
          {t("Continue to simulated payment", "अभ्यास भुगतान पर जाएँ")}
        </a>
      )}
      <div className="commerce-order-grid">
        <div className="commerce-flow">
          <section className="commerce-panel">
            <h2>
              {accepted
                ? t("Accepted terms", "स्वीकृत शर्तें")
                : t("Reviewed specification", "समीक्षित विवरण")}
            </h2>
            <p>
              {t("Revision", "संस्करण")} {revision} · {payload.terms}
            </p>
            {specification && (
              <Specifications
                specification={specification}
                locale={locale}
                requestedDate={payload.requestedDate}
              />
            )}
            <p>
              {t(
                "Change-of-mind returns are unavailable. Use order Help for damage, non-delivery or a wrong item.",
                "मन बदलने पर वापसी नहीं है। नुकसान या गलत कृति की सूचना ऑर्डर सहायता में दें।",
              )}
            </p>
            <TextLink to={"/shop/" + record.listing_slug}>
              {t("Return to artwork", "कृति पर लौटें")}
            </TextLink>
            {access === "buyer" &&
              ["expired", "released", "rejected"].includes(state) && (
                <TextLink
                  to={
                    "/shop/" +
                    record.listing_slug +
                    "/" +
                    offerTypes[kind].intent
                  }
                >
                  {t("Start again", "फिर शुरू करें")}
                </TextLink>
              )}
          </section>
          {(canRespond || canRelease || canAdvance) && (
            <section className="commerce-panel">
              <h2>{t("Order actions", "ऑर्डर विकल्प")}</h2>
              <div className="commerce-actions">
                {canRespond && (
                  <>
                    <form action={orderAction.bind(null, id, "accept")}>
                      <PendingButton
                        locale={locale}
                        text={
                          kind === "artisan"
                            ? t("Confirm availability", "उपलब्धता की पुष्टि करें")
                            : t("Confirm capacity", "क्षमता की पुष्टि करें")
                        }
                      />
                    </form>
                    <form action={orderAction.bind(null, id, "reject")}>
                      <PendingButton
                        locale={locale}
                        text={t("Decline request", "अनुरोध अस्वीकार करें")}
                        secondary
                      />
                    </form>
                    <form action={orderAction.bind(null, id, "callback")}>
                      <PendingButton
                        locale={locale}
                        text={t("Request callback", "वापस कॉल माँगें")}
                        secondary
                      />
                    </form>
                  </>
                )}
                {canRelease && (
                  <form action={orderAction.bind(null, id, "release")}>
                    <PendingButton
                      locale={locale}
                      text={
                        state === "held"
                          ? t("Release reservation", "आरक्षण छोड़ें")
                          : t("Withdraw request", "अनुरोध वापस लें")
                      }
                      secondary
                    />
                  </form>
                )}
              </div>
              {canAdvance && (
                <form
                  className="commerce-form"
                  action={orderAction.bind(null, id, "advance")}
                >
                  <input type="hidden" name="from" value={state} />
                  <label className="editorial-field">
                    {t("Fulfilment simulation", "डिलीवरी अभ्यास")}
                    <select name="scenario">
                      <option value="success">
                        {t("Successful checkpoint", "सफल चरण")}
                      </option>
                      <option value="failure">
                        {t("Failed checkpoint", "असफल चरण")}
                      </option>
                    </select>
                  </label>
                  <PendingButton
                    locale={locale}
                    text={
                      state === "paid"
                        ? t("Start preparation", "तैयारी शुरू करें")
                        : state === "preparing"
                          ? t("Record packing", "पैकिंग दर्ज करें")
                          : state === "packed"
                            ? t("Simulate dispatch", "अभ्यास भेजना दर्ज करें")
                            : t("Simulate delivery", "अभ्यास डिलीवरी दर्ज करें")
                    }
                  />
                </form>
              )}
            </section>
          )}
          {kind === "made_for_you" &&
            (change || (state === "paid" && access === "buyer")) && (
              <section className="commerce-panel">
                <h2>{t("Configuration changes", "कॉन्फ़िगरेशन में बदलाव")}</h2>
                {changeOpen && change.payload.specification && (
                  <>
                    <Specifications
                      specification={change.payload.specification}
                      locale={locale}
                      requestedDate={change.payload.requestedDate}
                    />
                    <PriceBreakdown
                      quote={change.payload.quote}
                      locale={locale}
                    />
                    <p>
                      {change.state === "pending"
                        ? t("Awaiting maker approval", "कारीगर की मंज़ूरी बाकी")
                        : t(
                            "Maker approved · awaiting buyer acceptance",
                            "कारीगर ने मंज़ूरी दी · खरीदार की पुष्टि बाकी",
                          )}
                    </p>
                    <div className="commerce-actions">
                      {access === "artisan" && change.state === "pending" && (
                        <>
                          <form
                            action={orderAction.bind(null, id, "offer-change")}
                          >
                            <input
                              type="hidden"
                              name="change"
                              value={change.id}
                            />
                            <PendingButton
                              locale={locale}
                              text={t(
                                "Approve proposed change",
                                "बदलाव को मंज़ूरी दें",
                              )}
                            />
                          </form>
                          <form
                            action={orderAction.bind(null, id, "reject-change")}
                          >
                            <input
                              type="hidden"
                              name="change"
                              value={change.id}
                            />
                            <PendingButton
                              locale={locale}
                              text={t(
                                "Decline proposed change",
                                "बदलाव अस्वीकार करें",
                              )}
                              secondary
                            />
                          </form>
                        </>
                      )}
                      {access === "buyer" && change.state === "offered" && (
                        <form
                          className="commerce-form"
                          action={orderAction.bind(null, id, "accept-change")}
                        >
                          <input
                            type="hidden"
                            name="change"
                            value={change.id}
                          />
                          <p>
                            {t("Simulated adjustment", "अभ्यास समायोजन")} ·{" "}
                            {priceText(
                              locale,
                              change.payload.quote.total - payload.quote.total,
                            )}
                          </p>
                          <PendingButton
                            locale={locale}
                            text={t("Accept revised terms", "नई शर्तें स्वीकार करें")}
                          />
                        </form>
                      )}
                      {access === "buyer" && (
                        <form action={orderAction.bind(null, id, "withdraw")}>
                          <PendingButton
                            locale={locale}
                            text={t(
                              "Withdraw proposed change",
                              "बदलाव का अनुरोध वापस लें",
                            )}
                            secondary
                          />
                        </form>
                      )}
                    </div>
                  </>
                )}
                {change && !changeOpen && (
                  <p>
                    {t("Last change", "पिछला बदलाव")} ·{" "}
                    {statusLabel(
                      locale,
                      change.state === "accepted"
                        ? "change_accepted"
                        : change.state === "rejected"
                          ? "change_declined"
                          : "change_withdrawn",
                    )}
                  </p>
                )}
                {!changeOpen &&
                  state === "paid" &&
                  access === "buyer" &&
                  rules &&
                  specification && (
                    <form
                      action={orderAction.bind(null, id, "propose")}
                      className="commerce-form"
                    >
                      <p>
                        {t(
                          "Propose approved choices before preparation begins. The maker reviews the specification and revised estimate before you accept.",
                          "तैयारी से पहले मंज़ूर विकल्प सुझाएँ। आपके स्वीकार करने से पहले कारीगर नया विवरण देखेंगे।",
                        )}
                      </p>
                      {rules.groups.map((group) => (
                        <div className="editorial-field" key={group.id}>
                          <label htmlFor={"revision-choice-" + group.id}>
                            {locale === "hi" ? group.hi : group.label}
                          </label>
                          <select
                            id={"revision-choice-" + group.id}
                            name={"choice-" + group.id}
                            defaultValue={specification.selected[group.id]}
                          >
                            {group.options.map((option) => (
                              <option value={option.id} key={option.id}>
                                {locale === "hi" ? option.hi : option.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))}
                      <PendingButton
                        locale={locale}
                        text={t(
                          "Request configuration change",
                          "बदलाव का अनुरोध भेजें",
                        )}
                      />
                    </form>
                  )}
              </section>
            )}
          {access === "buyer" && accepted && (
            <section className="commerce-panel" id="order-help">
              <h2>{t("Order Help", "ऑर्डर सहायता")}</h2>
              <form
                className="commerce-form"
                action={orderAction.bind(null, id, "help")}
              >
                <label className="editorial-field">
                  {t("Issue", "समस्या")}
                  <select name="category">
                    <option value="damage">
                      {t("Report damage", "नुकसान की रिपोर्ट")}
                    </option>
                    <option value="wrong-item">
                      {t("Wrong item", "गलत कृति")}
                    </option>
                    <option value="non-delivery">
                      {t("Non-delivery", "डिलीवरी नहीं हुई")}
                    </option>
                    <option value="scope">
                      {t("Specification mismatch", "विवरण में अंतर")}
                    </option>
                    <option value="other">{t("Other", "अन्य")}</option>
                  </select>
                </label>
                <label className="editorial-field">
                  {t("Describe the issue", "समस्या का विवरण")}
                  <textarea name="detail" maxLength={1200} required rows={3} />
                </label>
                <PendingButton
                  locale={locale}
                  text={t("Open Help case", "अभ्यास सहायता मामला खोलें")}
                />
              </form>
              {support.map((item) => (
                <TextLink key={item.id} to={"/cases/" + item.id}>
                  {t("Case recorded", "मामला दर्ज")} ·{" "}
                  {item.id.slice(0, 8).toUpperCase()}
                </TextLink>
              ))}
            </section>
          )}
        </div>
        <aside className="commerce-flow">
          <section
            className="commerce-panel"
            id={canPay ? "order-payment" : undefined}
            tabIndex={canPay ? -1 : undefined}
          >
            <h2>{t("Order total", "ऑर्डर का कुल")}</h2>
            <PriceBreakdown quote={payload.quote} locale={locale} />
            {canPay && (
              <form
                className="commerce-form"
                action={orderAction.bind(null, id, "pay")}
              >
                <p>
                  {t(
                    "This payment updates your demo order. No money is charged.",
                    "इस अभ्यास भुगतान से ऑर्डर अपडेट होगा। कोई राशि नहीं कटेगी।",
                  )}
                </p>
                <input type="hidden" name="key" value={randomUUID()} />
                <label className="commerce-check">
                  <input name="terms" type="checkbox" required />
                  {t(
                    "I accept the order terms and charges shown.",
                    "मैं दिखाई गई ऑर्डर शर्तें और शुल्क स्वीकार करता हूँ।",
                  )}
                </label>
                <label className="editorial-field">
                  {t("Payment simulation", "अभ्यास भुगतान")}
                  <select name="scenario">
                    <option value="success">
                      {t("Successful payment", "सफल भुगतान")}
                    </option>
                    <option value="decline">
                      {t("Declined payment", "अस्वीकृत भुगतान")}
                    </option>
                  </select>
                </label>
                <PendingButton
                  locale={locale}
                  text={t("Simulate payment", "अभ्यास भुगतान करें")}
                />
              </form>
            )}
            {payout && (
              <p>
                {t("Simulated maker payout", "कारीगर का अभ्यास भुगतान")} ·{" "}
                {priceText(locale, payout.amount_minor)}
              </p>
            )}
          </section>
          <section className="commerce-panel">
            <h2>{t("Order timeline", "ऑर्डर की समयरेखा")}</h2>
            <ol className="commerce-timeline">
              {history.map((entry) => (
                <li key={entry.id}>
                  <time dateTime={entry.created_at.toISOString()}>
                    {date(entry.created_at)} IST
                  </time>
                  <strong>{statusLabel(locale, entry.event)}</strong>
                  {entry.event === "request_channels" && (
                    <small>
                      {t("Simulated call language", "अभ्यास कॉल की भाषा")} ·{" "}
                      {entry.detail.language === "hi" ? "हिन्दी" : "English"} ·{" "}
                      {record.committed_slot
                        ? t("Capacity was precommitted", "क्षमता पहले से तय थी")
                        : t(
                            "Maker response requested",
                            "कारीगर की प्रतिक्रिया माँगी गई",
                          )}
                    </small>
                  )}
                  {entry.event === "dispatched" && (
                    <small>
                      {t("Simulated tracking", "अभ्यास ट्रैकिंग")} ·{" "}
                      {id.slice(0, 8).toUpperCase()}
                    </small>
                  )}
                </li>
              ))}
            </ol>
          </section>
          {access === "buyer" && accepted && (
            <a className="editorial-link" href="#order-help">
              {t("Get help with this order", "इस ऑर्डर में मदद लें")}
            </a>
          )}
        </aside>
      </div>
    </article>
  );
}
