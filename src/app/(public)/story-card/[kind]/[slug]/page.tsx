import Image from "next/image";
import { notFound } from "next/navigation";
import { Intro, TextLink } from "@/components/public/discovery-ui";
import { PrintCardButton } from "@/components/public/print-card-button";
import { getLocale } from "@/server/i18n/preference";
import { publicCardRecord, publicCardUrl } from "@/server/story-card";
import { translate } from "@/lib/discovery";

export default async function StoryCardPage({
  params,
}: {
  params: Promise<{ kind: string; slug: string }>;
}) {
  const [{ kind, slug }, locale] = await Promise.all([params, getLocale()]);
  const record = await publicCardRecord(kind, slug);
  if (!record) notFound();
  const t = translate(locale);
  const url = publicCardUrl(record.path);
  const qr = `/api/story-card/${kind}/${slug}`;
  return (
    <section className="site-width collection-page printable-story-card">
      <Intro
        eyebrow={t("Karigar story card", "कारीगर कहानी कार्ड")}
        title={record.title}
      >
        <p>{record.credit}</p>
      </Intro>
      <p>{record.body}</p>
      {url ? (
        <figure>
          <Image
            src={qr}
            alt={t(
              "QR code linking to this record",
              "इस रिकॉर्ड की कड़ी वाला क्यूआर कोड",
            )}
            width={360}
            height={360}
            unoptimized
          />
          <figcaption>{url.href}</figcaption>
        </figure>
      ) : (
        <p role="status">
          {t(
            "A sharing address is unavailable. You can still open the record below.",
            "साझा करने का पता उपलब्ध नहीं है। नीचे रिकॉर्ड खोल सकते हैं।",
          )}
        </p>
      )}
      <div className="story-card-actions">
        <TextLink to={record.path}>
          {t("Open original record", "मूल रिकॉर्ड खोलें")}
        </TextLink>
        {url && (
          <a className="editorial-link" href={qr + "?download=1"}>
            {t("Download QR image", "क्यूआर चित्र डाउनलोड करें")}
          </a>
        )}
        <PrintCardButton label={t("Print story card", "कार्ड छापें")} />
      </div>
      {url && ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname) && (
        <p className="story-card-actions">
          {t(
            "This address opens on the machine running Karigar. Set a reachable preview address for use on another device.",
            "यह पता कारीगर चलाने वाले उपकरण पर खुलेगा। दूसरे उपकरण के लिए पहुँच योग्य पता सेट करें।",
          )}
        </p>
      )}
    </section>
  );
}
