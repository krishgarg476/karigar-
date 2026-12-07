import { sampleBuyerMessage, sampleMakerReply } from "@/lib/commission";
import { translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";
import type { Message, Project } from "@/server/data/commissions";
import { ReadAloud } from "@/components/account/message-audio";
import { Operation, Simulation } from "./controls";

const lang = (value: string) => (value === "hi" ? "हिन्दी" : "English");

export function CommissionChat({
  project,
  messages,
  locale,
  viewer,
}: {
  project: Project;
  messages: Message[];
  locale: Locale;
  viewer: string;
}) {
  const t = translate(locale);
  const buyer = project.access === "buyer",
    maker = project.access === "artisan";
  const active = [
    "sent",
    "interested",
    "making",
    "ready",
    "dispatched",
    "delivered",
  ].includes(project.status);
  const callOpen =
    maker && active
      ? messages.findLast(
          (item) => item.call_state === "heard" && item.author === "buyer",
        )
      : undefined;
  return (
    <section className="commission-chat" aria-labelledby="commission-thread">
      <div className="commission-thread-heading">
        <h2 id="commission-thread">{t("Conversation", "बातचीत")}</h2>
        <p>
          {t(
            "Written messages and simulated calls · asynchronous",
            "लिखित संदेश और अभ्यास कॉल · अलग-अलग समय पर",
          )}
        </p>
      </div>
      {messages.length ? (
        <ol className="commission-thread">
          {messages.map((msg) => {
            const own = msg.actor_id === viewer;
            const visibleTranslation =
              msg.needs_review || msg.concern
                ? null
                : (msg.resolution ?? msg.translation);
            const recipientDisplay =
              visibleTranslation &&
              msg.target_locale !== msg.source_locale &&
              ((maker && msg.author === "buyer") ||
                (buyer && msg.author === "artisan"))
                ? visibleTranslation
                : msg.original;
            return (
              <li key={msg.id} className="commission-message" data-own={own}>
                <p className="editorial-kicker">
                  {msg.author === "buyer"
                    ? t("Buyer", "खरीदार")
                    : t("Maker", "कारीगर")}{" "}
                  ·{" "}
                  {msg.simulated_by
                    ? t(
                        "Simulated spoken reply · sample transcript",
                        "अभ्यास कॉल की प्रतिलिपि",
                      )
                    : msg.channel === "voice"
                      ? t(
                          "Spoken reply · simulated call",
                          "अभ्यास कॉल का मौखिक जवाब",
                        )
                      : msg.channel === "revision"
                        ? t("Revision request", "संशोधन अनुरोध")
                        : t("Written", "लिखित")}
                </p>
                <time
                  className="commission-message-meta"
                  dateTime={msg.created_at.toISOString()}
                >
                  {msg.created_at.toLocaleString(
                    locale === "hi" ? "hi-IN" : "en-IN",
                    {
                      timeZone: "Asia/Kolkata",
                      dateStyle: "medium",
                      timeStyle: "short",
                    },
                  )}{" "}
                  IST
                </time>
                <p
                  lang={
                    recipientDisplay === msg.original
                      ? msg.source_locale
                      : msg.target_locale
                  }
                >
                  {recipientDisplay}
                </p>
                <p className="commission-message-meta">
                  {visibleTranslation &&
                  msg.target_locale !== msg.source_locale ? (
                    <>
                      {msg.resolution
                        ? t("Sender-confirmed wording", "प्रेषक की पुष्टि वाले शब्द")
                        : t(
                            "Sample translation from",
                            "उदाहरण अनुवाद, मूल भाषा",
                          )}{" "}
                      · {lang(msg.source_locale)}
                    </>
                  ) : (
                    <>
                      {t("Original language", "मूल भाषा")} ·{" "}
                      {lang(msg.source_locale)}
                    </>
                  )}
                </p>
                {msg.target_locale !== msg.source_locale &&
                  visibleTranslation && (
                    <details className="commission-disclosure">
                      <summary>
                        {t(
                          "Compare original and translation",
                          "मूल और अनुवाद देखें",
                        )}
                      </summary>
                      <p lang={msg.source_locale}>{msg.original}</p>
                      <p lang={msg.target_locale}>{visibleTranslation}</p>
                      {msg.resolution && msg.translation && (
                        <p
                          className="commission-message-meta"
                          lang={msg.target_locale}
                        >
                          {t("Earlier sample translation", "पहला अभ्यास अनुवाद")}{" "}
                          · {msg.translation}
                        </p>
                      )}
                    </details>
                  )}
                {msg.has_audio && (
                  <audio
                    controls
                    preload="none"
                    aria-label={t(
                      "Permitted maker audio",
                      "अनुमति वाला कारीगर ऑडियो",
                    )}
                    src={"/api/commissions/" + project.id + "/audio/" + msg.id}
                  />
                )}
                {visibleTranslation && msg.call_state === "queued" && (
                  <ReadAloud
                    text={visibleTranslation}
                    language={msg.target_locale}
                  />
                )}
                {(msg.needs_review || msg.concern) && (
                  <p className="commerce-feedback">
                    {t(
                      "Translation needs confirmation before commercial terms can advance.",
                      "व्यावसायिक शर्तें आगे बढ़ाने से पहले अनुवाद की पुष्टि ज़रूरी है।",
                    )}
                    {msg.concern && <> · {msg.concern}</>}
                  </p>
                )}
                {msg.call_state !== "written" && (
                  <p className="commission-message-meta">
                    {msg.call_state === "missed"
                      ? t("Missed call", "छूटी कॉल")
                      : msg.call_state === "held"
                        ? t("Call held", "कॉल रुकी")
                        : msg.call_state === "heard"
                          ? t(
                              "Maker reviewed the local-language call",
                              "कारीगर ने स्थानीय भाषा का कॉल विवरण देखा",
                            )
                          : msg.call_state === "responded"
                            ? t("Maker responded", "कारीगर ने जवाब दिया")
                            : t(
                                "Local-language call queued",
                                "स्थानीय भाषा की कॉल कतार में",
                              )}
                    {msg.call_attempts > 0 && (
                      <>
                        {" "}
                        · {msg.call_attempts}/3 {t("attempts", "प्रयास")}
                      </>
                    )}
                  </p>
                )}
                {active && (buyer || maker) && (
                  <div className="commission-message-actions">
                    {maker &&
                      msg.call_state === "queued" &&
                      !msg.needs_review &&
                      !msg.concern && (
                        <Operation
                          id={project.id}
                          type="heard"
                          locale={locale}
                          label={t(
                            "Mark call readout heard",
                            "कॉल विवरण सुना दर्ज करें",
                          )}
                          quiet
                        >
                          <input type="hidden" name="message" value={msg.id} />
                        </Operation>
                      )}
                    {buyer &&
                      own &&
                      !msg.needs_review &&
                      !msg.concern &&
                      ["missed", "held"].includes(msg.call_state) &&
                      msg.call_attempts < 3 && (
                        <Operation
                          id={project.id}
                          type="retry"
                          locale={locale}
                          label={t("Retry simulated call", "अभ्यास कॉल फिर करें")}
                          quiet
                        >
                          <input type="hidden" name="message" value={msg.id} />
                          <Simulation
                            locale={locale}
                            good={t("Queue readout", "कॉल कतार में")}
                            bad={t("Missed call", "छूटी कॉल")}
                          />
                        </Operation>
                      )}
                    {buyer &&
                      own &&
                      msg.call_state === "missed" &&
                      msg.call_attempts >= 3 && (
                        <a href="#commission-help" className="editorial-link">
                          {t("Get help with this call", "इस कॉल पर सहायता लें")}
                        </a>
                      )}
                    {own && (msg.concern || msg.needs_review) && (
                      <Operation
                        id={project.id}
                        type="resolve"
                        locale={locale}
                        label={t(
                          "Confirm correct wording",
                          "सही शब्दों की पुष्टि करें",
                        )}
                        quiet
                      >
                        <input type="hidden" name="message" value={msg.id} />
                        <label className="editorial-field">
                          {t("Verified wording in", "सही शब्द इस भाषा में")}{" "}
                          {lang(msg.target_locale)}
                          <textarea
                            name="detail"
                            rows={3}
                            required
                            maxLength={1600}
                          />
                        </label>
                      </Operation>
                    )}
                    {buyer &&
                      project.phone_assisted &&
                      project.maker_language === "hi" &&
                      project.buyer_language === "en" &&
                      own &&
                      msg.call_state === "queued" &&
                      msg.original === sampleBuyerMessage &&
                      !msg.needs_review &&
                      !msg.concern && (
                        <Operation
                          id={project.id}
                          type="simulate-phone-reply"
                          locale={locale}
                          label={t(
                            "Run sample phone reply",
                            "कॉल का नमूना जवाब चलाएँ",
                          )}
                          quiet
                        >
                          <input type="hidden" name="message" value={msg.id} />
                        </Operation>
                      )}
                    {!own &&
                      !msg.concern &&
                      msg.source_locale !== msg.target_locale && (
                        <details className="commission-disclosure">
                          <summary>
                            {t(
                              "Raise a translation concern",
                              "अनुवाद की समस्या बताएँ",
                            )}
                          </summary>
                          <Operation
                            id={project.id}
                            type="concern"
                            locale={locale}
                            label={t("Submit concern", "समस्या दर्ज करें")}
                            quiet
                          >
                            <input
                              type="hidden"
                              name="message"
                              value={msg.id}
                            />
                            <label className="editorial-field">
                              {t(
                                "What needs clarification?",
                                "क्या स्पष्ट करना है?",
                              )}
                              <textarea
                                name="detail"
                                required
                                maxLength={1200}
                              />
                            </label>
                          </Operation>
                        </details>
                      )}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="commission-empty">
          {t(
            "The first message starts a private conversation with the maker.",
            "पहला संदेश कारीगर के साथ निजी बातचीत शुरू करता है।",
          )}
        </p>
      )}
      {active && (buyer || maker) && (
        <div className="commission-composer">
          <h3>
            {callOpen
              ? t("Respond to the simulated call", "अभ्यास कॉल का जवाब दें")
              : t("Write a message", "संदेश लिखें")}
          </h3>
          <Operation
            id={project.id}
            type="post"
            locale={locale}
            label={
              callOpen
                ? t("Send maker reply", "कारीगर का जवाब भेजें")
                : t("Send message", "संदेश भेजें")
            }
          >
            {callOpen && (
              <>
                <input type="hidden" name="reply" value={callOpen.id} />
                <input type="hidden" name="voice" value="on" />
              </>
            )}
            <label className="editorial-field">
              {callOpen
                ? t("Maker’s original words", "कारीगर के मूल शब्द")
                : t("Message", "संदेश")}
              <textarea name="body" rows={3} maxLength={1600} required />
            </label>
            <label className="editorial-field">
              {t("Source language", "मूल भाषा")}
              <select
                name="language"
                defaultValue={
                  buyer ? project.buyer_language : project.maker_language
                }
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी</option>
              </select>
            </label>
            {buyer && (
              <label className="commerce-check">
                <input type="checkbox" name="relay" defaultChecked />
                {t(
                  "Relay this message in a simulated maker call",
                  "यह संदेश कारीगर की अभ्यास कॉल में पढ़ें",
                )}
              </label>
            )}
            <details className="commission-disclosure">
              <summary>{t("Simulation options", "अभ्यास विकल्प")}</summary>
              {buyer && (
                <Simulation
                  locale={locale}
                  good={t("Queue call", "कॉल कतार में")}
                  bad={t("Missed call", "छूटी कॉल")}
                />
              )}
              <label className="commerce-check">
                <input type="checkbox" name="ambiguous" />
                {t(
                  "Flag unclear consequential wording",
                  "ज़रूरी अस्पष्ट शब्दों को चिह्नित करें",
                )}
              </label>
              {callOpen && (
                <>
                  <label className="editorial-field">
                    {t(
                      "Permitted audio (optional WAV or MP3, up to 1 MB)",
                      "अनुमति वाला ऑडियो (वैकल्पिक WAV या MP3, 1 MB तक)",
                    )}
                    <input
                      type="file"
                      name="audio"
                      accept="audio/wav,audio/x-wav,audio/mpeg"
                    />
                  </label>
                  <label className="commerce-check">
                    <input type="checkbox" name="consent" />
                    {t(
                      "I permit storing and playing this recording in the project.",
                      "मैं इस रिकॉर्डिंग को परियोजना में सहेजने और सुनाने की अनुमति देती/देता हूँ।",
                    )}
                  </label>
                </>
              )}
              <p className="results-note">
                {t(
                  "Sample line with a built-in translation",
                  "तैयार अभ्यास अनुवाद वाली पंक्ति",
                )}
              </p>
              <p lang={buyer ? "en" : "hi"}>
                {buyer ? sampleBuyerMessage : sampleMakerReply}
              </p>
              <p className="results-note">
                {t(
                  "Other cross-language wording requires sender confirmation.",
                  "दूसरी भाषा के नए शब्दों को प्रेषक की पुष्टि चाहिए।",
                )}
              </p>
            </details>
          </Operation>
        </div>
      )}
    </section>
  );
}
