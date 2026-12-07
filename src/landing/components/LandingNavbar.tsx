"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { BlockMark } from "@/components/creative/loom-motifs";
import { useLandingTransition } from "./LandingTransition";
import type { Locale } from "@/lib/i18n";

interface LandingNavbarProps {
  locale: Locale;
  accountPath?: string;
}

const APP_LINKS = [
  { href: "/explore", labelEn: "Explore", labelHi: "खोजें" },
  { href: "/shop", labelEn: "Shop", labelHi: "दुकान" },
  { href: "/makers", labelEn: "Meet the Makers", labelHi: "कारीगरों से मिलें" },
  {
    href: "/how-it-works",
    labelEn: "How It Works",
    labelHi: "यह कैसे काम करता है",
  },
  { href: "/about", labelEn: "About", labelHi: "हमारे बारे में" },
] as const;

export function LandingNavbar({ locale, accountPath }: LandingNavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const toggleButtonRef = useRef<HTMLButtonElement | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const { navigateToApp } = useLandingTransition();

  const isHi = locale === "hi";
  const resolvedAccountHref = accountPath ?? "/sign-in";
  const resolvedAccountLabel = accountPath
    ? isHi
      ? "खाता"
      : "Account"
    : isHi
      ? "साइन इन"
      : "Sign In";

  useEffect(() => {
    const updateScrollState = () => {
      setScrolled(window.scrollY > 36);
    };
    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScrollState);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        toggleButtonRef.current?.focus();
      }
    };
    const handleClickOutside = (e: globalThis.MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("mousedown", handleClickOutside);
    };
  }, [menuOpen]);

  const handleAppNavigation = (
    e: MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    setMenuOpen(false);
    navigateToApp(href);
  };

  return (
    <header
      data-scrolled={scrolled ? "true" : "false"}
      className="karigar-landing-nav fixed top-0 right-0 left-0 z-40"
    >
      <div className="mx-auto flex h-16 max-w-[90rem] items-center justify-between gap-4 px-4 sm:h-[4.5rem] sm:px-8 lg:px-14">
        <a
          href="#hero-story"
          aria-label="Karigar home"
          className="inline-flex min-h-[44px] items-center gap-2.5 text-[#272820] no-underline"
          style={{
            fontFamily: "var(--font-heading)",
            fontSize: "1.75rem",
            lineHeight: 1,
            letterSpacing: "0.095em",
          }}
        >
          <BlockMark className="h-[0.82em] w-[0.82em] shrink-0 text-[#813a27]" />
          <span lang="en">KARIGAR</span>
        </a>

        <nav
          aria-label="Landing navigation"
          className="hidden items-center gap-6 lg:flex xl:gap-8"
        >
          <a
            href="#hero-story"
            className="inline-flex min-h-[44px] items-center text-[0.875rem] font-[650] text-[#272820] underline-offset-4 hover:text-[#813a27] hover:underline"
          >
            {isHi ? "मुखपृष्ठ" : "Home"}
          </a>
          {APP_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={(e) => handleAppNavigation(e, item.href)}
              className="inline-flex min-h-[44px] items-center text-[0.875rem] font-[650] text-[#272820] underline-offset-4 hover:text-[#813a27] hover:underline"
            >
              {isHi ? item.labelHi : item.labelEn}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3 sm:gap-5">
          <Link
            href={resolvedAccountHref}
            onClick={(e) => handleAppNavigation(e, resolvedAccountHref)}
            className="hidden min-h-[44px] items-center text-[0.875rem] font-[650] text-[#272820] underline-offset-4 hover:text-[#813a27] hover:underline sm:inline-flex"
          >
            {resolvedAccountLabel}
          </Link>

          <Link
            href="/"
            onClick={(e) => handleAppNavigation(e, "/")}
            className="karigar-landing-btn-primary hidden sm:inline-flex"
          >
            {isHi ? "प्रवेश करें →" : "Get Started →"}
          </Link>

          <div ref={menuContainerRef} className="relative lg:hidden">
            <button
              ref={toggleButtonRef}
              type="button"
              aria-expanded={menuOpen}
              aria-controls="karigar-landing-mobile-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex h-11 w-11 cursor-pointer flex-col items-center justify-center gap-[6px] border border-[#c9baa4] bg-[#f5f0e6]/90 text-[#272820] transition-colors hover:border-[#263e53]"
            >
              <span
                className={`block h-[1.75px] w-5 bg-[#272820] transition-transform duration-200 ${
                  menuOpen ? "translate-y-[3.8px] rotate-45" : ""
                }`}
              />
              <span
                className={`block h-[1.75px] w-5 bg-[#272820] transition-transform duration-200 ${
                  menuOpen ? "-translate-y-[3.8px] -rotate-45" : ""
                }`}
              />
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  id="karigar-landing-mobile-menu"
                  initial={
                    shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }
                  }
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  className="karigar-landing-paper absolute right-0 mt-2 w-64 origin-top-right border border-[#c9baa4] bg-[#f5f0e6] p-5 shadow-[0_8px_24px_rgba(39,40,32,0.12)]"
                >
                  <p className="karigar-landing-kicker border-b border-[#c9baa4] pb-2.5">
                    {isHi ? "कारीगर निर्देशिका" : "Karigar Navigation"}
                  </p>
                  <ul className="mt-3 flex flex-col gap-1">
                    <li>
                      <a
                        href="#hero-story"
                        onClick={() => setMenuOpen(false)}
                        className="flex min-h-[44px] items-center text-[0.95rem] font-[650] text-[#272820] hover:text-[#813a27]"
                      >
                        {isHi ? "मुखपृष्ठ" : "Home"}
                      </a>
                    </li>
                    {APP_LINKS.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={(e) => handleAppNavigation(e, item.href)}
                          className="flex min-h-[44px] items-center text-[0.95rem] font-[650] text-[#272820] hover:text-[#813a27]"
                        >
                          {isHi ? item.labelHi : item.labelEn}
                        </Link>
                      </li>
                    ))}
                    <li className="border-t border-[#c9baa4] pt-2">
                      <Link
                        href={resolvedAccountHref}
                        onClick={(e) =>
                          handleAppNavigation(e, resolvedAccountHref)
                        }
                        className="flex min-h-[44px] items-center text-[0.95rem] font-[650] text-[#263e53] hover:text-[#813a27]"
                      >
                        {resolvedAccountLabel}
                      </Link>
                    </li>
                  </ul>
                  <div className="mt-3 pt-1">
                    <Link
                      href="/"
                      onClick={(e) => handleAppNavigation(e, "/")}
                      className="karigar-landing-btn-primary inline-flex w-full"
                    >
                      {isHi ? "प्रवेश करें →" : "Get Started →"}
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
}
