import Image from "next/image";
import { notFound } from "next/navigation";
import { sendStoryRequest } from "@/app/actions/story-review";
import { isSecret } from "@/server/data/identity";
import { readReview } from "@/server/data/review";
import { getLocale } from "@/server/i18n/preference";
import { getDatabase } from "@/server/runtime";

const labels = {
  en: {
    heading: "Private story review",
    kind: "Request type",
    correction: "Correction",
    addition: "Addition",
    removal: "Removal",
    details: "Details",
    send: "Send request",
    sent: "Your request was recorded for review.",
    illustrative: "DEMO • Illustrative story and images",
  },
  hi: {
    heading: "निजी कहानी समीक्षा",
    kind: "अनुरोध का प्रकार",
    correction: "सुधार",
    addition: "जानकारी जोड़ना",
    removal: "जानकारी हटाना",
    details: "विवरण",
    send: "अनुरोध भेजें",
    sent: "आपका अनुरोध समीक्षा के लिए दर्ज कर लिया गया है।",
    illustrative: "डेमो • उदाहरण की कहानी और चित्र",
  },
};

export default async function StoryReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { token } = await params;
  if (!isSecret(token)) notFound();
  const story = await readReview(await getDatabase(), token);
  if (!story) notFound();
  const t = labels[await getLocale()];
  const { status } = await searchParams;
  return (
    <main className="site-width access-page">
      <p className="planned-label">{t.heading}</p>
      <h1>{story.title}</h1>
      <p className="section-intro">{story.maker}</p>
      {story.illustrative && <p className="demo-label">{t.illustrative}</p>}
      <p>{story.body}</p>
      <div className="review-media">
        {story.media.map(({ slug, alt }) => (
          <Image
            key={slug}
            src={"/story-review/" + token + "/media/" + slug}
            alt={alt}
            width={240}
            height={144}
            unoptimized
          />
        ))}
      </div>
      {status === "sent" && (
        <p className="access-feedback" role="status">
          {t.sent}
        </p>
      )}
      <form className="access-form" action={sendStoryRequest.bind(null, token)}>
        <label>
          {t.kind}
          <select name="kind" required>
            {(["correction", "addition", "removal"] as const).map((kind) => (
              <option key={kind} value={kind}>
                {t[kind]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.details}
          <textarea name="message" required maxLength={2000} rows={4} />
        </label>
        <button className="button-link">{t.send}</button>
      </form>
    </main>
  );
}
