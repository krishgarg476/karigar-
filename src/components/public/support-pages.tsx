import Link from "next/link";
import { copy, type Locale } from "@/lib/i18n";
import { label, offerTypes, translate } from "@/lib/discovery";
import { imagePack } from "@/lib/editorial-assets";
import { Intro, StaticPhoto, TextLink } from "./discovery-ui";

const audiences = ["buyer", "artisan", "general", "business"] as const;
type Audience = (typeof audiences)[number];
export function isAudience(value: string): value is Audience {
  return audiences.some((audience) => audience === value);
}

function contactOptions(locale: Locale) {
  const t = translate(locale);
  return {
    buyer: {
      title: t("Buyers", "खरीदार"),
      description: t(
        "Get help with listings, orders and commissions.",
        "ऑफ़र, ऑर्डर और नई कृतियों के अनुरोध पर मदद पाएँ।",
      ),
      link: "/help",
      action: t("Open Help", "मदद खोलें"),
    },
    artisan: {
      title: t("Artisans", "कारीगर"),
      description: t(
        "Learn about story credits, assisted participation and Artisan Studio.",
        "कहानी के श्रेय, भाग लेने में सहायता और कारीगर स्टूडियो के बारे में जानें।",
      ),
      link: "/how-it-works#for-makers",
      action: t("Read about maker participation", "भागीदारी के बारे में पढ़ें"),
    },
    general: {
      title: t("General enquiries", "सामान्य पूछताछ"),
      description: t(
        "Find information about the project and how to use this demo.",
        "परियोजना के बारे में और डेमो इस्तेमाल करने की जानकारी पाएँ।",
      ),
      link: "/faq",
      action: t("Read the FAQs", "अक्सर पूछे जाने वाले सवाल पढ़ें"),
    },
    business: {
      title: t("Business partnerships", "व्यावसायिक साझेदारी"),
      description: t(
        "Read about the project and its approach to maker participation. A partnership enquiry channel is pending.",
        "परियोजना और कारीगरों की भागीदारी के बारे में पढ़ें। साझेदारी की पूछताछ का माध्यम आना बाकी है।",
      ),
      link: "/about",
      action: t("About Karigar", "कारीगर के बारे में"),
    },
  };
}

export function ContactDetail({
  locale,
  audience,
}: {
  locale: Locale;
  audience: Audience;
}) {
  const t = translate(locale);
  const entry = contactOptions(locale)[audience];
  return (
    <section className="site-width collection-page support-page">
      <div className="discovery-breadcrumb">
        <Link href="/contact">{t("Contact", "संपर्क")}</Link>
      </div>
      <Intro title={entry.title}>
        <p>{entry.description}</p>
      </Intro>
      <TextLink to={entry.link}>{entry.action}</TextLink>
    </section>
  );
}

function FAQs({ locale }: { locale: Locale }) {
  const t = translate(locale);
  const entries = [
    [
      t("Can I browse without an account?", "क्या बिना खाते के देख सकता हूँ?"),
      t(
        "Yes. Stories, artwork and maker profiles are open to visitors. A buyer account lets you contribute and interact.",
        "हाँ। कहानियाँ, कृतियाँ और कारीगरों की प्रोफ़ाइल सभी देख सकते हैं। योगदान और प्रतिक्रिया के लिए खरीदार खाता चाहिए।",
      ),
    ],
    [
      t(
        "Can I buy something I saw in a community story?",
        "क्या समुदाय की कहानी में दिखी कृति खरीद सकता हूँ?",
      ),
      t(
        "Community stories are editorial. Linked offers in the Shop have their own status, maker-approved terms and purchase paths.",
        "समुदाय की कहानियाँ संपादकीय हैं। दुकान में जुड़े ऑफ़र की अपनी स्थिति, कारीगर की मंज़ूर शर्तें और अलग खरीद प्रक्रिया है।",
      ),
    ],
    [
      t("How do commissions work?", "नई कृति कैसे बनवाई जाती है?"),
      t(
        "You will share a brief and references. The maker responds in writing or through an asynchronous demo call. Both sides approve the same proposal before an advance.",
        "आप ब्रीफ़ और संदर्भ साझा करेंगे। कारीगर लिखकर या बाद में डेमो कॉल से जवाब देंगे। अग्रिम से पहले दोनों पक्ष एक ही प्रस्ताव को मंज़ूरी देंगे।",
      ),
    ],
    [
      t(
        "How does delivery work in this preview?",
        "इस झलक में डिलीवरी कैसे काम करती है?",
      ),
      t(
        "Stock, custody, shipping and payments are designated as demo operations. Terms and timing belong to the specific offer.",
        "स्टॉक, अभिरक्षा, भेजना और भुगतान डेमो प्रक्रियाएँ हैं। शर्तें और समय हर ऑफ़र में अलग होंगे।",
      ),
    ],
    [
      t("How do I recover my account?", "मैं अपना खाता कैसे वापस पाऊँ?"),
      t(
        "Request recovery with your registration email. The local operator can retrieve the expiring link from the demo outbox.",
        "रजिस्ट्रेशन वाले ईमेल से अनुरोध करें। स्थानीय ऑपरेटर डेमो आउटबॉक्स से सीमित समय वाला लिंक ले सकते हैं।",
      ),
    ],
  ];
  return (
    <div className="support-accordions">
      {entries.map(([question, answer]) => (
        <details key={question}>
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>
      ))}
    </div>
  );
}

export function SupportPage({
  locale,
  section,
}: {
  locale: Locale;
  section:
    "about" | "how-it-works" | "contact" | "faq" | "help" | "privacy" | "terms";
}) {
  const t = translate(locale);
  const title = copy[locale].sections[section].title;
  const policy = section === "privacy" || section === "terms";
  return (
    <section className="site-width collection-page support-page">
      <Intro
        title={title}
        eyebrow={policy ? copy[locale].policyDraft : undefined}
      >
        {policy && (
          <p>
            {t(
              "Draft · Pending review and approval for a live service.",
              "मसौदा · वास्तविक सेवा के लिए समीक्षा और मंज़ूरी बाकी है।",
            )}
          </p>
        )}
        {section === "help" && (
          <p>
            {t(
              "Find account help, understand offer types and learn how support will work.",
              "खाते की मदद पाएँ, ऑफ़र के प्रकार समझें और सहायता की प्रक्रिया जानें।",
            )}
          </p>
        )}
      </Intro>
      {section === "about" && (
        <div className="support-spread">
          <div>
            <h2>{t("Craft, in context", "संदर्भ के साथ शिल्प")}</h2>
            <p>
              {t(
                "Karigar brings together craft stories, the people behind them and artwork they choose to offer. The journal can feature a story before a maker chooses to sell.",
                "कारीगर शिल्प की कहानियों, उन्हें बनाने वाले लोगों और उनके चुने हुए काम को एक साथ लाता है। बिक्री का फ़ैसला होने से पहले भी कोई कहानी पत्रिका में आ सकती है।",
              )}
            </p>
            <p>
              {t(
                "This local demonstration uses fictional workshop records and illustrative imagery to show how discovery and assisted selling could work.",
                "स्थानीय डेमो में काल्पनिक कार्यशालाओं और उदाहरण चित्रों से खोज और बिक्री में सहायता की प्रक्रिया दिखाई गई है।",
              )}
            </p>
            <TextLink to="/explore">
              {t("Read the journal", "पत्रिका पढ़ें")}
            </TextLink>
          </div>
          <figure>
            <StaticPhoto image={imagePack.clay} locale={locale} />
            <figcaption>
              {t("DEMO · AI illustration", "डेमो · एआई उदाहरण")}
            </figcaption>
          </figure>
        </div>
      )}
      {section === "how-it-works" && (
        <div className="support-prose">
          <section>
            <h2>{t("Discover a maker", "कारीगर खोजें")}</h2>
            <p>
              {t(
                "Browse the journal, the maker directory or the Shop. Story confirmation, partnership and approval of a specific listing are separate steps.",
                "पत्रिका, कारीगरों की सूची या दुकान देखें। कहानी की पुष्टि, साझेदारी और किसी ऑफ़र की मंज़ूरी अलग-अलग चरण हैं।",
              )}
            </p>
          </section>
          <section>
            <h2>{t("Four ways to begin", "चार अलग शुरुआतें")}</h2>
            <dl className="piece-specs">
              <div>
                <dt>{label(locale, offerTypes.store.title)}</dt>
                <dd>
                  {t(
                    "A finished piece is reserved in checkout before payment.",
                    "तैयार कृति भुगतान से पहले चेकआउट में आरक्षित होती है।",
                  )}
                </dd>
              </div>
              <div>
                <dt>{label(locale, offerTypes.artisan.title)}</dt>
                <dd>
                  {t(
                    "Ask to buy a specific piece. The maker confirms availability first.",
                    "किसी ख़ास कृति को खरीदने का अनुरोध करें। पहले कारीगर उपलब्धता की पुष्टि करते हैं।",
                  )}
                </dd>
              </div>
              <div>
                <dt>{label(locale, offerTypes.made_for_you.title)}</dt>
                <dd>
                  {t(
                    "Choose from approved options for an existing design. Review your choices before a request.",
                    "मौजूदा डिज़ाइन के मंज़ूर विकल्प चुनें। अनुरोध से पहले अपने विकल्प जाँचें।",
                  )}
                </dd>
              </div>
              <div>
                <dt>{label(locale, offerTypes.commission.title)}</dt>
                <dd>
                  {t(
                    "Send a brief and discuss a new piece. Both parties approve a single proposal version.",
                    "ब्रीफ़ भेजें और नई कृति पर चर्चा करें। दोनों पक्ष प्रस्ताव के एक ही संस्करण को मंज़ूरी देते हैं।",
                  )}
                </dd>
              </div>
            </dl>
            <TextLink to="/shop">
              {t("See the demo collection", "डेमो संग्रह देखें")}
            </TextLink>
          </section>
          <section id="for-makers">
            <h2>{t("For makers", "कारीगरों के लिए")}</h2>
            <p>
              {t(
                "A story-only link lets a maker review their representation. Selling requires separate approval. Makers can use Studio or, in future workflows, receive asynchronous calls and review translations.",
                "सिर्फ़ कहानी वाला लिंक कारीगर को अपना विवरण देखने देता है। बिक्री के लिए अलग मंज़ूरी चाहिए। कारीगर स्टूडियो का उपयोग कर सकते हैं या भविष्य में बाद में जवाब देने वाले कॉल और अनुवाद की समीक्षा कर सकेंगे।",
              )}
            </p>
          </section>
        </div>
      )}
      {section === "contact" && (
        <div className="contact-directory">
          {audiences.map((audience) => {
            const entry = contactOptions(locale)[audience];
            return (
              <article key={audience}>
                <h2>{entry.title}</h2>
                <p>{entry.description}</p>
                <TextLink to={"/contact/" + audience}>{entry.action}</TextLink>
              </article>
            );
          })}
        </div>
      )}
      {section === "faq" && <FAQs locale={locale} />}
      {section === "help" && (
        <div className="support-prose">
          <section>
            <h2>{t("Account access", "खाते में प्रवेश")}</h2>
            <TextLink to="/recover">
              {t("Recover your account", "अपना खाता वापस पाएँ")}
            </TextLink>
          </section>
          <section>
            <h2>
              {t("Order or commission support", "ऑर्डर या नई कृति में सहायता")}
            </h2>
            <p>
              {t(
                "Buyer and artisan cases will follow the connected workspace flow. Case intake is pending.",
                "खरीदार और कारीगर अपने कार्यक्षेत्र से सहायता ले सकेंगे। मामले दर्ज करने की सुविधा आना बाकी है।",
              )}
            </p>
            <TextLink to="/help/cases">
              {t("Buyer Help Centre", "खरीदार सहायता केंद्र")}
            </TextLink>
          </section>
          <section>
            <h2>
              {t("Stories and image rights", "कहानियाँ और तस्वीरों के अधिकार")}
            </h2>
            <p>
              {t(
                "Open the story and use Report story to raise a private concern about attribution, rights or privacy.",
                "कहानी खोलकर श्रेय, अधिकार या गोपनीयता के बारे में निजी तौर पर रिपोर्ट करें।",
              )}
            </p>
            <TextLink to="/explore">{t("Find a story", "कहानी खोजें")}</TextLink>
          </section>
          <section>
            <h2>{t("Common questions", "आम सवाल")}</h2>
            <FAQs locale={locale} />
          </section>
        </div>
      )}
      {policy && (
        <div className="support-prose">
          {section === "privacy" ? (
            <>
              <section>
                <h2>{t("Accounts and contributions", "खाते और योगदान")}</h2>
                <p>
                  {t(
                    "The local demo stores account data, submitted stories and public comments. Public text and attribution appear in the journal. Contact leads and reports are stored separately with restricted access.",
                    "स्थानीय डेमो खाते, कहानियाँ और टिप्पणियाँ रखता है। सार्वजनिक पाठ और श्रेय पत्रिका में दिखते हैं। संपर्क और रिपोर्ट सीमित पहुँच में अलग रखे जाते हैं।",
                  )}
                </p>
              </section>
              <section>
                <h2>{t("Language and sign-in", "भाषा और साइन इन")}</h2>
                <p>
                  {t(
                    "This demo uses cookies to remember your language and verify your session.",
                    "यह डेमो भाषा याद रखने और सत्र की पुष्टि के लिए कुकीज़ का उपयोग करता है।",
                  )}
                </p>
              </section>
            </>
          ) : (
            <>
              <section>
                <h2>{t("Demonstration offers", "डेमो ऑफ़र")}</h2>
                <p>
                  {t(
                    "The sample offers, prices, custody and shipment details illustrate how the marketplace could work. Checkout, payment and commission agreements belong to later stages.",
                    "ऑफ़र, कीमत, अभिरक्षा और भेजने के उदाहरण बाज़ार की प्रक्रिया दिखाते हैं। चेकआउट, भुगतान और नई कृति के समझौते अगले चरणों में हैं।",
                  )}
                </p>
              </section>
              <section>
                <h2>{t("Contributor rights", "योगदानकर्ता के अधिकार")}</h2>
                <p>
                  {t(
                    "Share material you have permission to use, and credit its source. Use the story’s report function for rights or attribution concerns.",
                    "वही सामग्री साझा करें जिसके उपयोग की अनुमति हो और स्रोत को श्रेय दें। अधिकार या श्रेय की चिंता के लिए कहानी की रिपोर्ट करें।",
                  )}
                </p>
              </section>
            </>
          )}
        </div>
      )}
    </section>
  );
}
