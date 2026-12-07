import Image from "next/image";
import { notFound } from "next/navigation";
import { scopedReferences } from "@/server/data/commissions";
import { getDatabase } from "@/server/runtime";
import { getLocale } from "@/server/i18n/preference";
import { translate } from "@/lib/discovery";

export default async function ReferencePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const [{ token }, locale] = await Promise.all([params, getLocale()]);
  const pack = await scopedReferences(await getDatabase(), token);
  if (!pack) notFound();
  const t = translate(locale);
  return (
    <main className="site-width commission-page commission-share">
      <p className="editorial-kicker">KARIGAR · Preview</p>
      <h1>{t("Visual references", "दृश्य संदर्भ")}</h1>
      <p>
        {t(
          "The buyer approved these images and notes for this project. Review the actual images before committing to a design.",
          "खरीदार ने इस परियोजना के लिए ये चित्र और नोट मंज़ूर किए हैं। डिज़ाइन तय करने से पहले चित्र देखें।",
        )}
      </p>
      <p>
        {t("This link expires", "लिंक की समय सीमा")} ·{" "}
        <time dateTime={pack.expires.toISOString()}>
          {pack.expires.toLocaleString(locale === "hi" ? "hi-IN" : "en-IN", {
            timeZone: "Asia/Kolkata",
          })}{" "}
          IST
        </time>
      </p>
      <div className="commission-references">
        {pack.assets.map((asset) => (
          <figure key={asset.id}>
            <Image
              src={"/commission-reference/" + token + "/asset/" + asset.id}
              width={300}
              height={260}
              unoptimized
              alt={asset.alt}
            />
            <figcaption>{asset.note}</figcaption>
          </figure>
        ))}
      </div>
    </main>
  );
}
