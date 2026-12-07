"use client";

import { Component, useEffect, type ReactNode } from "react";
import Link from "next/link";
import type { Locale } from "@/lib/i18n";
import type { SampledBackdrop } from "@/landing/lib/frames";
import { markLandingSeen } from "@/landing/lib/firstVisit";
import { LandingTransitionProvider } from "./components/LandingTransition";
import { LandingNavbar } from "./components/LandingNavbar";
import { HeroExperience } from "./components/HeroExperience";
import { OrganicSectionDivider } from "./components/OrganicSectionDivider";
import { KarigarIntroduction } from "./components/KarigarIntroduction";
import { EditorialStatement } from "./components/EditorialStatement";
import { CraftDiscovery } from "./components/CraftDiscovery";
import { MakerJourney } from "./components/MakerJourney";
import { LandingCTA } from "./components/LandingCTA";

interface LandingPageProps {
  frames: string[];
  sampledBackdrop: SampledBackdrop;
  locale: Locale;
  accountPath?: string;
  availableCrafts: string[];
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class LandingErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen flex-col items-center justify-center bg-[#f5f0e6] px-6 text-center text-[#272820]">
          <h1
            style={{
              fontFamily: "var(--font-heading)",
              fontSize: "3rem",
              letterSpacing: "0.09em",
            }}
          >
            KARIGAR
          </h1>
          <p className="mt-3 max-w-md text-[#575346]">
            Discover the stories, skill and people behind India&apos;s handmade
            work.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-4">
            <Link
              href="/"
              onClick={() => markLandingSeen()}
              className="karigar-landing-btn-primary inline-flex"
            >
              Enter Karigar →
            </Link>
            <Link
              href="/explore"
              onClick={() => markLandingSeen()}
              className="karigar-landing-btn-outline inline-flex"
            >
              Explore Stories
            </Link>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

export function LandingPage({
  frames,
  sampledBackdrop,
  locale,
  accountPath,
  availableCrafts,
}: LandingPageProps) {
  useEffect(() => {
    markLandingSeen();
  }, []);

  return (
    <div className="karigar-landing min-h-screen">
      <LandingErrorBoundary>
        <LandingTransitionProvider>
          <LandingNavbar locale={locale} accountPath={accountPath} />

          <main id="main-content" className="w-full overflow-x-clip">
            <HeroExperience frames={frames} sampledBackdrop={sampledBackdrop} />

            <OrganicSectionDivider
              topColor="linear-gradient(90deg, #E1D4C2 0%, #DBCBBA 50%, #D8C6B2 100%)"
              bottomColor="#F5F0E6"
              backFoldColor="#E5D5BC"
              accentLineColor="#AC8956"
              variant="torn-paper"
            />

            <KarigarIntroduction />

            <EditorialStatement />

            <OrganicSectionDivider
              topColor="#F5F0E6"
              bottomColor="#ECE2D0"
              accentLineColor="#AC8956"
              variant="soft-wave"
            />

            <CraftDiscovery availableCrafts={availableCrafts} />

            <OrganicSectionDivider
              topColor="#ECE2D0"
              bottomColor="#F5F0E6"
              accentLineColor="#AC8956"
              variant="soft-wave"
            />

            <MakerJourney />

            <OrganicSectionDivider
              topColor="#F5F0E6"
              bottomColor="#813A27"
              backFoldColor="#A65339"
              accentLineColor="#F5F0E6"
              variant="torn-paper"
            />

            <LandingCTA />
          </main>
        </LandingTransitionProvider>
      </LandingErrorBoundary>
    </div>
  );
}
