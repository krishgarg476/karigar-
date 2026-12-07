import Link from "next/link";
import { CommissionSync } from "@/components/commission/commission-sync";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { CommissionChat } from "@/components/commission/chat";
import {
  Confirm,
  Operation,
  Simulation,
  commissionLabel,
} from "@/components/commission/controls";
import { ProjectPanel } from "@/components/commission/project-panel";
import { ProposalPanel } from "@/components/commission/proposal";
import { TextLink } from "@/components/public/discovery-ui";
import { briefFields } from "@/lib/commission";
import {
  nameIn,
  param,
  priceText,
  translate,
  type QueryProps,
} from "@/lib/discovery";
import { commissionDetail } from "@/server/data/commissions";
import { supportQueue } from "@/server/data/operations";
import { workspacePaths } from "@/server/data/identity";
import { getLocale } from "@/server/i18n/preference";
import { getActor, getDatabase } from "@/server/runtime";

export default async function CommissionProject({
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
  const data = await commissionDetail(db, actor.id, id);
  if (!data) notFound();
  const { project, assets, events, proposals } = data;
  const cases = (await supportQueue(db, actor.id)).filter(
    (item) => item.project_id === id,
  );
  const t = translate(locale);
  const buyer = project.access === "buyer",
    maker = project.access === "artisan",
    coordinator = project.access === "coordinator";
  const draft = project.status === "draft";
  const active = ["sent", "interested"].includes(project.status);
  const showAssets =
    !maker ||
    project.route === "digital" ||
    project.delivery_state === "delivered";
  const feedback = param(query, "feedback");
  const referencePanel = (
    <section className="commission-project-section">
      <h2>{t("Reference pack", "संदर्भ पैक")}</h2>
      <p>
        {project.route === "physical"
          ? t(
              "Assigned coordinator · Print delivery",
              "नियुक्त समन्वयक · प्रिंट डिलीवरी",
            )
          : t("Lightweight digital delivery", "हल्की डिजिटल डिलीवरी")}{" "}
        · {commissionLabel(locale, project.delivery_state)}
      </p>
      {project.route === "physical" && (
        <p>
          {t("Separate visual-brief fee", "दृश्य ब्रीफ़ का अलग शुल्क")} ·{" "}
          {priceText(locale, project.fee_minor)} · Preview
        </p>
      )}
      {assets.length && showAssets ? (
        <div className="commission-references">
          {assets.map((asset) => (
            <figure key={asset.id}>
              <Image
                src={"/api/commissions/" + id + "/image/" + asset.id}
                width={300}
                height={260}
                alt={asset.alt}
                unoptimized
              />
              <figcaption>{asset.note}</figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <p>
          {assets.length
            ? t(
                "Your coordinator will deliver the approved print pack.",
                "समन्वयक मंज़ूर प्रिंट पैक देंगे।",
              )
            : t(
                "This brief has no reference images.",
                "इस ब्रीफ़ में संदर्भ चित्र नहीं हैं।",
              )}
        </p>
      )}
      {project.references_reviewed_at && (
        <p className="commerce-feedback">
          {t("Maker reviewed the references", "कारीगर ने संदर्भ देखे")}
        </p>
      )}
    </section>
  );
  const briefPanel = (
    <section className="commission-project-section">
      <h2>{t("Original brief", "मूल ब्रीफ़")}</h2>
      <dl className="commission-detail-list">
        {briefFields.map(([key, en, hi]) => (
          <div key={key}>
            <dt>{t(en, hi)}</dt>
            <dd>{project.brief[key]}</dd>
          </div>
        ))}
        <div>
          <dt>{t("Budget request", "माँगा गया बजट")}</dt>
          <dd>
            {priceText(locale, project.brief.budgetMin)} –{" "}
            {priceText(locale, project.brief.budgetMax)}
          </dd>
        </div>
        <div>
          <dt>{t("Requested date", "माँगी गई तारीख")}</dt>
          <dd>{project.brief.date || t("Flexible", "लचीली")}</dd>
        </div>
      </dl>
    </section>
  );
  const history = (anchor?: string) => (
    <section
      className="commission-history commission-project-section"
      id={anchor}
    >
      <h2>{t("Progress history", "प्रगति का इतिहास")}</h2>
      <ol>
        {events.map((entry) => (
          <li key={entry.id}>
            <time dateTime={entry.created_at.toISOString()}>
              {entry.created_at.toLocaleString(
                locale === "hi" ? "hi-IN" : "en-IN",
                { timeZone: "Asia/Kolkata" },
              )}{" "}
              IST
            </time>
            <strong>{commissionLabel(locale, entry.kind)}</strong>
            {entry.detail && <p>{entry.detail}</p>}
          </li>
        ))}
      </ol>
    </section>
  );
  const deliveryTask = coordinator &&
    active &&
    ["queued", "prepared"].includes(project.delivery_state) && (
      <section className="commission-project-section">
        <h2>{t("Record print delivery", "प्रिंट डिलीवरी दर्ज करें")}</h2>
        <p>
          {t(
            "Use the buyer-approved images and notes above. Record the simulated handoff and ask the maker to confirm review in their project.",
            "ऊपर के मंज़ूर चित्र और नोट इस्तेमाल करें। अभ्यास हस्तांतरण दर्ज करें और कारीगर से समीक्षा की पुष्टि कराएँ।",
          )}
        </p>
        <Operation
          id={id}
          type={project.delivery_state === "queued" ? "prepare" : "deliver"}
          locale={locale}
          label={
            project.delivery_state === "queued"
              ? t("Mark pack prepared", "पैक तैयार दर्ज करें")
              : t("Record simulated delivery", "अभ्यास डिलीवरी दर्ज करें")
          }
        >
          <label className="editorial-field">
            {t("Evidence or handoff note", "सबूत या हस्तांतरण नोट")}
            <textarea name="evidence" maxLength={1200} required />
          </label>
        </Operation>
        <details className="commission-disclosure">
          <summary>
            {t("Delivery could not be completed", "डिलीवरी पूरी नहीं हुई")}
          </summary>
          <Operation
            id={id}
            type="delivery-failed"
            locale={locale}
            label={t(
              "Record failure and refund fee",
              "असफलता और शुल्क वापसी दर्ज करें",
            )}
            quiet
          >
            <label className="editorial-field">
              {t("Reason for failed delivery", "डिलीवरी असफल होने का कारण")}
              <textarea name="evidence" maxLength={1200} required />
            </label>
          </Operation>
        </details>
      </section>
    );
  return (
    <article
      className="site-width commission-page collection-page"
      data-project-updated={feedback === "saved"}
    >
      <header className="commission-masthead">
        <div>
          <TextLink
            to={workspacePaths[project.access] + "#workspace-commissions"}
          >
            {t("Commissions", "कमीशन")}
          </TextLink>
          <p className="editorial-kicker">
            {t("Commission", "अभ्यास · कमीशन")} / {id.slice(0, 8).toUpperCase()}
          </p>
          <h1>
            {draft
              ? t("Review your brief", "अपना ब्रीफ़ देखें")
              : coordinator
                ? t("Visual-brief delivery", "दृश्य ब्रीफ़ डिलीवरी")
                : project.brief.object}
          </h1>
          <p>
            {nameIn(locale, project.maker)} ·{" "}
            {commissionLabel(locale, project.status)}
          </p>
        </div>
        {!draft && !coordinator && (
          <ProjectPanel
            label={t("Project details", "परियोजना विवरण")}
            close={t("Close project details", "परियोजना विवरण बंद करें")}
          >
            {briefPanel}
            {referencePanel}
            {proposals.length > 0 && (
              <p>
                {t("Current proposal", "मौजूदा प्रस्ताव")} · V
                {proposals[0].version}
                {project.paid_version && (
                  <> · {t("Advance paid", "अग्रिम दर्ज")}</>
                )}
              </p>
            )}
            {history()}
          </ProjectPanel>
        )}
      </header>
      {feedback && (
        <p
          role={feedback === "saved" ? "status" : "alert"}
          className="commerce-feedback"
        >
          {commissionLabel(locale, feedback)}
        </p>
      )}
      {draft ? (
        <div className="commission-review">
          <div>
            {briefPanel}
            {referencePanel}
          </div>
          <aside className="commission-project-section">
            <h2>{t("Send this brief", "यह ब्रीफ़ भेजें")}</h2>
            <p>
              {t(
                "River Loom will see this exact set of notes and images. The budget and date are requests, subject to a later maker proposal.",
                "कारीगर यही नोट और चित्र देखेंगे। बजट और तारीख अनुरोध हैं; बाद में कारीगर प्रस्ताव देंगे।",
              )}
            </p>
            {project.route === "physical" && (
              <p>
                {t(
                  "The simulated print fee covers preparation and delivery. Successful delivery keeps the fee even if no commission follows. Failed delivery refunds it.",
                  "अभ्यास प्रिंट शुल्क में तैयारी और डिलीवरी हैं। सफल डिलीवरी पर कमीशन न होने के बाद भी शुल्क रहेगा। असफलता पर शुल्क लौटेगा।",
                )}
              </p>
            )}
            <Operation
              id={id}
              type="send"
              locale={locale}
              label={
                project.route === "physical"
                  ? t("Simulate fee and send brief", "शुल्क का अभ्यास देकर ब्रीफ़ भेजें")
                  : t("Send reviewed brief", "समीक्षित ब्रीफ़ भेजें")
              }
            >
              <Confirm>
                {t(
                  "I reviewed the exact brief, references and delivery route.",
                  "मैंने ठीक यही ब्रीफ़, संदर्भ और डिलीवरी विकल्प देखे हैं।",
                )}
              </Confirm>
              {project.route === "physical" && (
                <Simulation
                  locale={locale}
                  good={t("Successful fee payment", "सफल शुल्क भुगतान")}
                  bad={t("Declined fee payment", "अस्वीकृत शुल्क भुगतान")}
                />
              )}
            </Operation>
            <TextLink to={"/commission/new?listing=" + project.listing_slug}>
              {t("Start a corrected draft", "सुधारा हुआ मसौदा शुरू करें")}
            </TextLink>
          </aside>
        </div>
      ) : coordinator ? (
        <div className="commission-review">
          <div>
            {referencePanel}
            {history()}
          </div>
          <aside>{deliveryTask}</aside>
        </div>
      ) : (
        <div className="commission-workspace">
          <div className="commission-main">
            {active && maker && project.status === "sent" && (
              <div className="commission-inline">
                <Operation
                  id={id}
                  type="interested"
                  locale={locale}
                  label={t("Mark interested", "रुचि दर्ज करें")}
                />
                <Operation
                  id={id}
                  type="decline"
                  locale={locale}
                  label={t("Decline enquiry", "पूछताछ अस्वीकार करें")}
                  quiet
                />
              </div>
            )}
            {(buyer || maker) && (
              <>
                <Link
                  className="editorial-link"
                  href={workspacePaths[actor.role] + "/messages"}
                >
                  ← Messages
                </Link>
                <CommissionSync
                  id={id}
                  latest={data.messages.at(-1)?.id}
                  event={events.at(-1)?.id?.toString()}
                />
                <CommissionChat
                  project={project}
                  messages={data.messages}
                  locale={locale}
                  viewer={actor.id}
                />
              </>
            )}
            <ProposalPanel data={data} locale={locale} />
          </div>
          <aside className="commission-side">
            <section className="commission-project-section">
              <h2>{t("Project record", "परियोजना रिकॉर्ड")}</h2>
              <p>
                {t("Reference route", "संदर्भ का रास्ता")} ·{" "}
                {project.route === "physical"
                  ? t("Print delivery", "प्रिंट डिलीवरी")
                  : t("Digital link", "डिजिटल लिंक")}
              </p>
              {proposals.length > 0 && (
                <a className="editorial-link" href="#proposals">
                  {t("See proposal versions", "प्रस्ताव के संस्करण देखें")}
                </a>
              )}
              <a className="editorial-link" href="#commission-progress">
                {t("See progress history", "प्रगति देखें")}
              </a>
              {active &&
                (buyer || maker) &&
                project.route === "digital" &&
                assets.length > 0 && (
                  <>
                    <Operation
                      id={id}
                      type="new-link"
                      locale={locale}
                      label={t(
                        "Open scoped reference link",
                        "सीमित संदर्भ लिंक खोलें",
                      )}
                      quiet
                    />
                    <Operation
                      id={id}
                      type="revoke-link"
                      locale={locale}
                      label={t("Revoke reference links", "संदर्भ लिंक रद्द करें")}
                      quiet
                    />
                  </>
                )}
              {active &&
                maker &&
                assets.length > 0 &&
                !project.references_reviewed_at &&
                project.delivery_state === "delivered" && (
                  <Operation
                    id={id}
                    type="review-references"
                    locale={locale}
                    label={t(
                      "Confirm I reviewed the references",
                      "संदर्भों की समीक्षा की पुष्टि करें",
                    )}
                  >
                    <label className="commerce-check">
                      <input type="checkbox" name="confirms" required />
                      {t(
                        "I opened or was shown the actual images and read their notes.",
                        "मैंने असली चित्र देखे और उनके नोट पढ़े हैं।",
                      )}
                    </label>
                  </Operation>
                )}
              {active && buyer && (
                <Operation
                  id={id}
                  type="withdraw"
                  locale={locale}
                  label={t("Withdraw enquiry", "पूछताछ वापस लें")}
                  quiet
                />
              )}
            </section>
            {maker &&
              project.paid_version &&
              ["making", "ready", "dispatched"].includes(project.status) && (
                <section className="commission-project-section">
                  <h2>{t("Record progress", "प्रगति दर्ज करें")}</h2>
                  <Operation
                    id={id}
                    type="progress"
                    locale={locale}
                    label={
                      project.status === "making"
                        ? t("Mark ready", "तैयार दर्ज करें")
                        : project.status === "ready"
                          ? t("Simulate dispatch", "अभ्यास डिस्पैच दर्ज करें")
                          : t("Simulate delivery", "अभ्यास डिलीवरी दर्ज करें")
                    }
                  >
                    <input type="hidden" name="from" value={project.status} />
                    <label className="editorial-field">
                      {t("Milestone note", "चरण का नोट")}
                      <textarea name="note" maxLength={1200} required />
                    </label>
                    <Simulation
                      locale={locale}
                      good={t("Successful checkpoint", "सफल चरण")}
                      bad={t("Failed checkpoint", "असफल चरण")}
                    />
                  </Operation>
                </section>
              )}
            {history("commission-progress")}
            <details
              className="commission-project-section commission-disclosure"
              id="commission-help"
            >
              <summary>
                {t("Get help with this commission", "इस कमीशन में मदद लें")}
              </summary>
              {cases.map((item) => (
                <TextLink key={item.id} to={"/cases/" + item.id}>
                  {t("View Help case", "सहायता मामला देखें")} · {item.status}
                </TextLink>
              ))}
              <Operation
                id={id}
                type="help"
                locale={locale}
                label={t("Open Help request", "अभ्यास सहायता अनुरोध खोलें")}
                quiet
              >
                <label className="editorial-field">
                  {t("Describe the issue", "समस्या बताएँ")}
                  <textarea name="note" maxLength={1200} required />
                </label>
              </Operation>
            </details>
          </aside>
        </div>
      )}
    </article>
  );
}
