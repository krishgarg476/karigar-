import { Intro, TextLink } from "@/components/public/discovery-ui";
import { translate } from "@/lib/discovery";
import { getLocale } from "@/server/i18n/preference";

export default async function DeviceCheck() {
  const t = translate(await getLocale());
  const checks = [
    {
      title: t("Motion and layout", "गति और विन्यास"),
      note: t(
        "Open Home in portrait and landscape. Scroll past the films, then return. Enable reduced motion and check that posters and captions remain available.",
        "मुखपृष्ठ को फ़ोन की दोनों दिशाओं में खोलें। फ़िल्मों के आगे जाएँ, फिर लौटें। कम गति की सेटिंग में पोस्टर और कैप्शन की जाँच करें।",
      ),
      link: "/",
      action: t("Open Home", "मुखपृष्ठ खोलें"),
    },
    {
      title: t("Camera placement", "कैमरे से कृति रखें"),
      note: t(
        "Use a reachable HTTPS preview. On Android Chrome use Scene Viewer. On iOS Safari use Quick Look. Place the bowl on a level surface and compare its size with an 18 cm reference. Reposition, rotate and exit. Check the fallback after denying permission.",
        "पहुँच वाले HTTPS पृष्ठ पर Android Chrome में Scene Viewer या iOS Safari में Quick Look खोलें। समतल सतह पर कटोरा रखें और 18 सेमी के माप से तुलना करें। घुमाएँ, जगह बदलें और बाहर निकलें। अनुमति न देने पर उपलब्ध विकल्प देखें।",
      ),
      link: "/shop/low-clay-bowl",
      action: t("Open Low clay bowl", "नीचा मिट्टी का कटोरा देखें"),
    },
    {
      title: t("Touch, keyboard and narration", "स्पर्श, कीबोर्ड और वर्णन"),
      note: t(
        "Use the workshop with VoiceOver or TalkBack, and with an external keyboard where possible. Move between stations, test the text alternative, and verify that narration and room sound start only when requested.",
        "कार्यशाला में VoiceOver या TalkBack और संभव हो तो बाहरी कीबोर्ड का उपयोग करें। स्थान बदलें, लिखित विकल्प पढ़ें और जाँचें कि आवाज़ तभी शुरू हो जब आप उसे चुनें।",
      ),
      link: "/workshop",
      action: t("Open Workshop", "कार्यशाला खोलें"),
    },
    {
      title: t("Microphone and private playback", "माइक्रोफ़ोन और निजी रिकॉर्डिंग"),
      note: t(
        "Use two approved local test accounts on an order that already has a conversation. Deny and re-enable microphone permission, record a short sample with consent, and play it in both sessions. Check that other accounts cannot open its link.",
        "बातचीत वाले ऑर्डर पर दो स्वीकृत स्थानीय परीक्षण खाते इस्तेमाल करें। माइक्रोफ़ोन की अनुमति रोकें और फिर दें। सहमति से छोटा नमूना रिकॉर्ड करें और दोनों सत्रों में सुनें। जाँचें कि अन्य खाते उसका लिंक नहीं खोल सकते।",
      ),
      link: "/buyer/messages",
      action: t("Open Buyer messages", "खरीदार के संदेश खोलें"),
    },
    {
      title: t("Print and scan", "छापें और स्कैन करें"),
      note: t(
        "Use a second device to scan the printed story card. Check that it opens the same artwork on the authorized preview domain.",
        "दूसरे उपकरण से छपा कृति कार्ड स्कैन करें। जाँचें कि वही कृति स्वीकृत पूर्वावलोकन डोमेन पर खुलती है।",
      ),
      link: "/story-card/artwork/low-clay-bowl",
      action: t("Open the story card", "कृति का कार्ड खोलें"),
    },
  ];
  return (
    <section className="site-width collection-page support-page">
      <Intro title={t("Device check", "उपकरण की जाँच")}>
        <p>
          {t(
            "Use this checklist on an actual phone or tablet. Record the model, operating system, browser, assistive technology and observed result for each step.",
            "यह सूची असली फ़ोन या टैबलेट पर इस्तेमाल करें। हर चरण का परिणाम, मॉडल, ऑपरेटिंग सिस्टम, ब्राउज़र और सहायक तकनीक लिखें।",
          )}
        </p>
      </Intro>
      <ol className="work-timeline">
        {checks.map((check) => (
          <li key={check.link}>
            <h2>{check.title}</h2>
            <p>{check.note}</p>
            <TextLink to={check.link}>{check.action}</TextLink>
          </li>
        ))}
      </ol>
    </section>
  );
}
