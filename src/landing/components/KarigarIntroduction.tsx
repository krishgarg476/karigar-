"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArchitecturalDiscoveryCard } from "./ArchitecturalDiscoveryCard";

const DISCOVERY_CARDS = [
  {
    title: "Every craft tells a story.",
    description:
      "Discover the traditions, techniques, and personal journeys behind India's handmade creations.",
    actionLabel: "Explore stories →",
    href: "#statement",
    imageSrc: "/landing/images/card-stories.jpg",
    imageAlt: "Artisan hands shaping clay on a traditional potter's wheel",
    bgColor: "#4c543a",
  },
  {
    title: "Made with meaning.",
    description:
      "Discover handmade pieces and explore artwork offered by the artisans who create it.",
    actionLabel: "Discover artwork →",
    href: "#crafts",
    imageSrc: "/landing/images/card-artwork.jpg",
    imageAlt: "Traditional crimson and olive Indian hand embroidery detail",
    bgColor: "#8f432c",
  },
  {
    title: "Meet the hands behind it.",
    description:
      "Get to know the makers, their inspiration, their skills, and the individual stories behind their work.",
    actionLabel: "Meet the makers →",
    href: "#journey",
    imageSrc: "/landing/images/card-makers.jpg",
    imageAlt:
      "Illustrative portrait of a craftsperson working in a sunlit pottery studio",
    bgColor: "#813a27",
  },
];

export function KarigarIntroduction() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      id="philosophy"
      className="karigar-landing-paper relative bg-[#f5f0e6] px-5 pt-6 pb-20 sm:px-8 sm:pt-10 sm:pb-24 md:pb-28"
    >
      {/* Low-contrast festival fabric pennants near upper edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none mx-auto flex max-w-6xl items-start justify-between overflow-hidden opacity-25"
      >
        <svg
          viewBox="0 0 360 72"
          className="h-12 w-48 sm:h-16 sm:w-72"
          fill="none"
        >
          <path
            d="M0,10 Q180,46 360,8"
            stroke="#a65339"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
          <polygon points="34,19 52,22 40,46" fill="#ac8956" />
          <polygon points="78,26 96,28 84,54" fill="#a65339" />
          <polygon points="126,30 144,31 133,57" fill="#626b4c" />
          <polygon points="174,31 192,31 183,56" fill="#ac8956" />
          <polygon points="222,28 240,26 232,52" fill="#a65339" />
          <polygon points="270,22 288,19 282,45" fill="#626b4c" />
        </svg>

        <svg
          viewBox="0 0 360 72"
          className="hidden h-16 w-72 sm:block"
          fill="none"
        >
          <path
            d="M0,8 Q180,46 360,10"
            stroke="#a65339"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
          <polygon points="72,19 90,22 78,45" fill="#626b4c" />
          <polygon points="120,26 138,28 128,52" fill="#a65339" />
          <polygon points="168,31 186,31 177,56" fill="#ac8956" />
          <polygon points="216,31 234,30 227,57" fill="#626b4c" />
          <polygon points="264,28 282,26 276,54" fill="#a65339" />
          <polygon points="308,22 326,19 320,46" fill="#ac8956" />
        </svg>
      </div>

      {/* Centered Editorial Heading & Printed Stamp */}
      <motion.div
        initial={shouldReduceMotion ? undefined : { y: 14 }}
        whileInView={{ y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto mt-2 max-w-3xl text-center"
      >
        <h2
          className="karigar-landing-heading text-[#813a27]"
          style={{
            fontSize: "clamp(2.35rem, 5.2vw, 4.1rem)",
            lineHeight: 0.98,
          }}
        >
          Look beyond the product.
          <br />
          Discover the hands that made it.
        </h2>

        <div className="mt-5 flex justify-center">
          <span className="karigar-landing-stamp karigar-landing-kicker inline-block -rotate-1 px-4 py-1.5">
            Every craft has a story
          </span>
        </div>

        <p className="mx-auto mt-6 max-w-xl text-[0.98rem] leading-[1.7] text-[#575346] sm:text-[1.04rem]">
          Karigar brings you closer to India&apos;s artisans, their traditions,
          and the stories woven into every handmade creation. Discover the
          people behind the work, understand their craft, and find meaningful
          ways to support what they create.
        </p>
      </motion.div>

      {/* Three Architectural Discovery Cards */}
      <div className="mx-auto mt-14 grid max-w-5xl grid-cols-1 gap-9 sm:mt-16 md:grid-cols-3 md:gap-7 lg:gap-9">
        {DISCOVERY_CARDS.map((card, index) => (
          <ArchitecturalDiscoveryCard
            key={card.title}
            {...card}
            delayIndex={index}
          />
        ))}
      </div>
    </section>
  );
}
