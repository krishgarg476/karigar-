"use client";

import { useState, type MouseEvent } from "react";
import Link from "next/link";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { BlockMark } from "@/components/creative/loom-motifs";
import { useLandingTransition } from "./LandingTransition";

interface HeroBrandOverlayProps {
  scrollYProgress: MotionValue<number>;
}

export function HeroBrandOverlay({ scrollYProgress }: HeroBrandOverlayProps) {
  const shouldReduceMotion = useReducedMotion();
  const [interactive, setInteractive] = useState(true);
  const { navigateToApp } = useLandingTransition();

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (shouldReduceMotion) {
      if (!interactive) setInteractive(true);
      return;
    }
    const shouldBeInteractive = latest < 0.16;
    if (shouldBeInteractive !== interactive) {
      setInteractive(shouldBeInteractive);
    }
  });

  const scrollOpacity = useTransform(
    scrollYProgress,
    [0, 0.02, 0.18],
    [1, 1, 0],
  );
  const scrollVeilOpacity = useTransform(scrollYProgress, [0, 0.18], [1, 0]);
  const translateY = useTransform(
    scrollYProgress,
    [0, 0.18],
    shouldReduceMotion ? [0, 0] : [0, -72],
  );
  const filter = useTransform(
    scrollYProgress,
    [0, 0.18],
    shouldReduceMotion
      ? ["blur(0px)", "blur(0px)"]
      : ["blur(0px)", "blur(8px)"],
  );

  const opacity = shouldReduceMotion ? 1 : scrollOpacity;
  const veilOpacity = shouldReduceMotion ? 1 : scrollVeilOpacity;
  const isInteractive = Boolean(shouldReduceMotion) || interactive;

  const handleEnterApp = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    navigateToApp(href);
  };

  return (
    <>
      {/* Localized warm parchment studio veil for legible editorial contrast */}
      <motion.div
        aria-hidden="true"
        style={{ opacity: veilOpacity }}
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[54%] sm:h-[46%]"
      >
        <div
          className="h-full w-full"
          style={{
            background:
              "linear-gradient(180deg, rgba(245, 240, 230, 0.90) 0%, rgba(237, 226, 212, 0.72) 52%, rgba(235, 223, 207, 0.24) 80%, rgba(235, 223, 207, 0) 100%)",
          }}
        />
      </motion.div>

      {/* Hero branding overlay exiting upward during the first ~18% of scroll */}
      <motion.div
        style={{
          opacity,
          y: translateY,
          filter,
          willChange: shouldReduceMotion
            ? undefined
            : "transform, opacity, filter",
        }}
        className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col items-center px-5 pt-22 text-center sm:pt-24 md:pt-26"
      >
        <div className="mb-2 flex items-center gap-2.5 text-[#813a27] opacity-90 sm:mb-3">
          <span className="h-px w-6 bg-[#c9baa4]" aria-hidden="true" />
          <BlockMark className="h-5 w-5 text-[#813a27]" />
          <span className="h-px w-6 bg-[#c9baa4]" aria-hidden="true" />
        </div>

        <h1
          className="karigar-landing-heading text-[#813a27] uppercase"
          style={{
            fontSize: "clamp(3.15rem, min(8.8vw, 13.5vh), 7.75rem)",
            lineHeight: 0.88,
            letterSpacing: "0.09em",
          }}
        >
          Karigar
        </h1>

        <p
          className="karigar-landing-heading mt-2.5 text-[#272820] sm:mt-3 md:whitespace-nowrap"
          style={{
            fontSize: "clamp(1.2rem, min(2.25vw, 3.6vh), 2.05rem)",
            lineHeight: 1.18,
          }}
        >
          Behind every craft, there is a story.
        </p>

        <p className="mt-2 max-w-md text-[0.9rem] leading-[1.5] text-[#575346] sm:mt-2.5 sm:text-[1rem]">
          Celebrating the hands behind India&apos;s handmade heritage.
        </p>

        <div
          className={`mt-5 flex flex-wrap items-center justify-center gap-3 sm:mt-6 sm:gap-4 ${
            isInteractive ? "pointer-events-auto" : "pointer-events-none"
          }`}
        >
          <Link
            href="/"
            onClick={(e) => handleEnterApp(e, "/")}
            tabIndex={isInteractive ? 0 : -1}
            className="karigar-landing-btn-primary inline-flex"
          >
            Explore Karigar →
          </Link>
          <a
            href="#philosophy"
            tabIndex={isInteractive ? 0 : -1}
            className="karigar-landing-btn-outline inline-flex"
          >
            Explore the Story
          </a>
        </div>
      </motion.div>
    </>
  );
}
