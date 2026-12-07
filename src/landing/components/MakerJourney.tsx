"use client";

import { motion, useReducedMotion } from "framer-motion";

const STAGES = [
  {
    step: "01",
    title: "Discover",
    description:
      "Explore a craft, learn its story, and understand the work behind it.",
  },
  {
    step: "02",
    title: "Connect",
    description:
      "Meet the makers and discover the handmade pieces and possibilities they choose to offer.",
  },
  {
    step: "03",
    title: "Make it yours",
    description:
      "Explore available artwork, maker-approved customization, or discuss a new commission with a participating artisan.",
  },
];

function StageIllustration({ index }: { index: number }) {
  if (index === 0) {
    return (
      <svg
        viewBox="0 0 96 96"
        className="h-20 w-20"
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx="48"
          cy="50"
          r="30"
          stroke="#ac8956"
          strokeWidth="3.2"
          fill="#faf7f1"
        />
        <circle
          cx="48"
          cy="50"
          r="25"
          stroke="#272820"
          strokeOpacity="0.25"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <rect x="43" y="14" width="10" height="7" rx="1.5" fill="#ac8956" />
        <path
          d="M48 38 C52 44 58 46 60 50 C54 52 50 56 48 62 C46 56 42 52 36 50 C38 46 44 44 48 38 Z"
          stroke="#813a27"
          strokeWidth="1.6"
          fill="#a65339"
          fillOpacity="0.22"
        />
        <circle cx="48" cy="50" r="3" fill="#813a27" />
        <path
          d="M35 61 C42 64 54 64 61 61"
          stroke="#4c543a"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (index === 1) {
    return (
      <svg
        viewBox="0 0 96 96"
        className="h-20 w-20"
        fill="none"
        aria-hidden="true"
      >
        <circle
          cx="48"
          cy="48"
          r="34"
          fill="#faf7f1"
          stroke="#c9baa4"
          strokeWidth="1.2"
        />
        <path
          d="M36 30 H60 L56 36 C64 42 66 56 58 66 H38 C30 56 32 42 40 36 Z"
          fill="#a65339"
          fillOpacity="0.2"
          stroke="#813a27"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M35 49 H61 M36 56 H60"
          stroke="#813a27"
          strokeWidth="1.3"
          strokeDasharray="3 3"
        />
        <path
          d="M66 28 L52 70"
          stroke="#272820"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="67" cy="27" r="2.2" fill="#813a27" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 96 96"
      className="h-20 w-20"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="48"
        cy="48"
        r="34"
        fill="#faf7f1"
        stroke="#c9baa4"
        strokeWidth="1.2"
      />
      <rect
        x="24"
        y="34"
        width="48"
        height="30"
        rx="2"
        fill="#e5d5bc"
        stroke="#272820"
        strokeWidth="1.6"
      />
      <path
        d="M48 34 V64 M24 49 H72"
        stroke="#813a27"
        strokeWidth="2"
        strokeDasharray="4 2.5"
      />
      <path
        d="M48 49 C40 41 36 45 43 49 C36 53 40 57 48 49 C56 41 60 45 53 49 C60 53 56 57 48 49 Z"
        fill="#a65339"
        stroke="#813a27"
        strokeWidth="1.3"
      />
    </svg>
  );
}

export function MakerJourney() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      id="journey"
      className="karigar-landing-paper relative bg-[#f5f0e6] px-5 pt-20 pb-24 sm:px-8 sm:pt-24 sm:pb-28"
    >
      <motion.div
        initial={shouldReduceMotion ? undefined : { y: 14 }}
        whileInView={{ y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-3xl text-center"
      >
        <p className="karigar-landing-kicker mb-2">How Karigar works</p>
        <h2
          className="karigar-landing-heading text-[#272820]"
          style={{
            fontSize: "clamp(2.45rem, 5.2vw, 4.1rem)",
            lineHeight: 0.98,
          }}
        >
          Closer to the hands
          <br />
          that create.
        </h2>
      </motion.div>

      <div className="relative mx-auto mt-14 max-w-5xl sm:mt-16">
        <svg
          viewBox="0 0 1000 120"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute top-1 left-0 hidden w-full md:block"
        >
          <motion.path
            d="M160,64 C270,28 360,96 500,62 C640,28 730,96 840,60"
            stroke="#813a27"
            strokeWidth="2.2"
            strokeLinecap="round"
            initial={shouldReduceMotion ? { pathLength: 1 } : { pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 1.2, ease: "easeInOut" }}
          />
          <path
            d="M160,64 C270,28 360,96 500,62 C640,28 730,96 840,60"
            stroke="#faf7f1"
            strokeOpacity="0.65"
            strokeWidth="1.4"
            strokeDasharray="5 9"
            strokeLinecap="round"
          />
          <path
            d="M840,60 L876,34"
            stroke="#272820"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="876" cy="34" r="1.5" fill="#faf7f1" />
        </svg>

        <div className="relative z-10 grid grid-cols-1 gap-12 md:grid-cols-3 md:gap-10">
          {STAGES.map((stage, idx) => (
            <motion.div
              key={stage.step}
              initial={shouldReduceMotion ? undefined : { y: 14 }}
              whileInView={{ y: 0 }}
              viewport={{ once: true, amount: 0.05 }}
              transition={{
                duration: 0.45,
                delay: shouldReduceMotion ? 0 : idx * 0.1,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="relative flex flex-col items-center text-center"
            >
              {idx < STAGES.length - 1 && (
                <div
                  aria-hidden="true"
                  className="absolute -bottom-9 left-1/2 h-6 w-px -translate-x-1/2 border-l-2 border-dashed border-[#813a27]/60 md:hidden"
                />
              )}

              <div className="relative flex items-center justify-center rounded-full bg-[#f5f0e6] p-2">
                <StageIllustration index={idx} />
                <span className="karigar-landing-stamp karigar-landing-kicker absolute -top-1 -right-2 -rotate-3 px-2 py-0.5">
                  {stage.step}
                </span>
              </div>

              <h3 className="karigar-landing-heading mt-5 text-[1.85rem] leading-none text-[#813a27]">
                {stage.title}
              </h3>

              <p className="mt-3 max-w-xs text-[0.9rem] leading-[1.65] text-[#575346]">
                {stage.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
