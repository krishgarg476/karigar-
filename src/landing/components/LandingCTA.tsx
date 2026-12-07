"use client";

import type { MouseEvent } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { BlockMark } from "@/components/creative/loom-motifs";
import { useLandingTransition } from "./LandingTransition";

const FOOTER_ROUTES = [
  { href: "/explore", label: "Explore" },
  { href: "/shop", label: "Shop" },
  { href: "/makers", label: "Meet the Makers" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/about", label: "About" },
  { href: "/help", label: "Help & Support" },
] as const;

export function LandingCTA() {
  const shouldReduceMotion = useReducedMotion();
  const { navigateToApp } = useLandingTransition();

  const handleNavigate = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    navigateToApp(href);
  };

  return (
    <footer className="karigar-landing-closing karigar-landing-paper relative bg-[#813a27] px-5 pt-14 pb-12 text-[#f5f0e6] sm:px-8 sm:pt-20 sm:pb-16">
      {/* Low-contrast hand-stitched embroidery border pattern */}
      <div
        aria-hidden="true"
        className="mx-auto mb-12 flex max-w-5xl items-center justify-center gap-3 opacity-40"
      >
        <span className="h-px flex-1 border-t border-dashed border-[#e5d5bc]" />
        <svg width="88" height="16" viewBox="0 0 88 16" fill="none">
          <path
            d="M4,8 L14,3 L24,8 L14,13 Z M34,8 L44,3 L54,8 L44,13 Z M64,8 L74,3 L84,8 L74,13 Z"
            stroke="#e5d5bc"
            strokeWidth="1.2"
          />
        </svg>
        <span className="h-px flex-1 border-t border-dashed border-[#e5d5bc]" />
      </div>

      <motion.div
        initial={shouldReduceMotion ? undefined : { y: 14 }}
        whileInView={{ y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-3xl text-center"
      >
        <h2
          className="karigar-landing-heading text-[#f5f0e6]"
          style={{
            fontSize: "clamp(2.65rem, 6vw, 4.9rem)",
            lineHeight: 0.94,
          }}
        >
          Every craft has a story.
          <br />
          Make it yours.
        </h2>

        <p className="mx-auto mt-5 max-w-lg text-[0.98rem] leading-[1.65] text-[#e5d5bc] sm:text-[1.05rem]">
          Made by hands. Carried by stories. Enter the Karigar platform to
          browse the craft journal, explore handmade pieces, and connect with
          participating artisans.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
          <Link
            href="/"
            onClick={(e) => handleNavigate(e, "/")}
            className="karigar-landing-btn-primary inline-flex w-full max-w-xs sm:w-auto"
          >
            Explore Karigar →
          </Link>
          <Link
            href="/shop"
            onClick={(e) => handleNavigate(e, "/shop")}
            className="karigar-landing-btn-outline inline-flex w-full max-w-xs sm:w-auto"
          >
            Browse the Shop
          </Link>
          <Link
            href="/explore"
            onClick={(e) => handleNavigate(e, "/explore")}
            className="inline-flex min-h-[44px] items-center px-3 text-[0.875rem] font-semibold text-[#f5f0e6] underline underline-offset-4 hover:text-[#e5d5bc]"
          >
            Read the Journal ↗
          </Link>
        </div>
      </motion.div>

      {/* Colophon connecting back to real Karigar platform destinations */}
      <div className="mx-auto mt-16 flex max-w-[90rem] flex-col items-center justify-between gap-5 border-t border-dashed border-[#e5d5bc]/35 pt-7 text-center sm:mt-20 lg:flex-row lg:text-left">
        <div className="flex flex-col items-center gap-1 lg:items-start">
          <a
            href="#hero-story"
            className="inline-flex items-center gap-2 text-[#f5f0e6] no-underline hover:opacity-85"
            style={{
              fontFamily: "var(--font-heading)",
              fontSize: "1.45rem",
              letterSpacing: "0.095em",
            }}
          >
            <BlockMark className="h-[0.8em] w-[0.8em] text-[#e5d5bc]" />
            <span>KARIGAR</span>
          </a>
          <p className="text-[0.8rem] text-[#e5d5bc]/90">
            A journal and collection of handmade work.
          </p>
        </div>

        <nav aria-label="Karigar platform links">
          <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            {FOOTER_ROUTES.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={(e) => handleNavigate(e, item.href)}
                  className="inline-flex min-h-[44px] items-center text-[0.85rem] font-semibold text-[#f5f0e6] underline-offset-4 hover:text-[#e5d5bc] hover:underline"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
