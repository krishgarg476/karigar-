import "@fontsource/instrument-serif/latin-400-italic.css";
import "@/landing/styles/landing.css";

import type { Metadata } from "next";
import { LandingPage } from "@/landing/LandingPage";
import { getFramePaths, SAMPLED_BACKDROP } from "@/landing/lib/frames";
import { workspacePaths } from "@/server/data/identity";
import { discoveryContext } from "@/server/discovery";
import { getLocale } from "@/server/i18n/preference";
import { getActor } from "@/server/runtime";

export const metadata: Metadata = {
  title: "Our Story",
  description:
    "Discover the hands, stories, and living craft traditions behind India's handmade creations.",
};

export default async function LandingRoutePage() {
  const [locale, actor, discovery] = await Promise.all([
    getLocale(),
    getActor(),
    discoveryContext().catch(() => null),
  ]);

  const frames = getFramePaths();
  const availableCrafts = discovery
    ? discovery.catalogue.crafts.map((craft) => craft.slug)
    : ["textiles", "ceramics"];

  return (
    <>
      {frames.length > 0 && (
        <link rel="preload" as="image" href={frames[0]} fetchPriority="high" />
      )}
      <LandingPage
        frames={frames}
        sampledBackdrop={SAMPLED_BACKDROP}
        locale={locale}
        accountPath={actor ? workspacePaths[actor.role] : undefined}
        availableCrafts={availableCrafts}
      />
    </>
  );
}
