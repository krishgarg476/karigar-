"use client";

import type { MouseEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { useLandingTransition } from "./LandingTransition";

interface CraftCategory {
  title: string;
  subtitle: string;
  note: string;
  imageSrc: string;
  imageAlt: string;
  spanClass: string;
  variant:
    "textile-label" | "signboard" | "jharokha" | "brass-folio" | "miniature";
  craftSlug?: string;
  fallbackHref: string;
}

const CRAFT_CATEGORIES: CraftCategory[] = [
  {
    title: "Textiles & Embroidery",
    subtitle: "Spun threads, handlooms, and centuries of stitchwork",
    note: "Warp, weft & needle",
    imageSrc: "/landing/images/craft-textiles.jpg",
    imageAlt:
      "Handloom weaver working traditional natural-dyed threads on a wooden loom",
    spanClass: "md:col-span-7",
    variant: "textile-label",
    craftSlug: "textiles",
    fallbackHref: "/shop",
  },
  {
    title: "Pottery & Ceramics",
    subtitle: "River clay, earthen kilns, and wheel-thrown stillness",
    note: "Earth, water & fire",
    imageSrc: "/landing/images/craft-pottery.jpg",
    imageAlt:
      "Traditional Indian terracotta pots and vessels dried in sunlit warmth",
    spanClass: "md:col-span-5",
    variant: "signboard",
    craftSlug: "ceramics",
    fallbackHref: "/shop",
  },
  {
    title: "Woodcraft",
    subtitle: "Hand-carved teak blocks and chisels shaped by patience",
    note: "Carved by grain",
    imageSrc: "/landing/images/craft-woodcraft.jpg",
    imageAlt:
      "Intricately hand-carved Indian floral wooden block for textile printing",
    spanClass: "md:col-span-4",
    variant: "jharokha",
    craftSlug: "woodwork",
    fallbackHref: "/shop",
  },
  {
    title: "Metalwork",
    subtitle: "Lost-wax molds, hammered brass, and glowing hearth forms",
    note: "Molten & hammered",
    imageSrc: "/landing/images/craft-metalwork.jpg",
    imageAlt:
      "Handcrafted metal sculptures and earthen molds inside an artisan workshop",
    spanClass: "md:col-span-4",
    variant: "brass-folio",
    craftSlug: "metalwork",
    fallbackHref: "/shop",
  },
  {
    title: "Block Print & Folk Art",
    subtitle: "Mineral pigments and living motifs pressed onto cotton cloth",
    note: "Pigment & line",
    imageSrc: "/landing/images/craft-painting.jpg",
    imageAlt:
      "Traditional Indian folk painting with rich natural mineral pigments",
    spanClass: "md:col-span-4",
    variant: "miniature",
    craftSlug: "block-print",
    fallbackHref: "/explore",
  },
];

function CraftCard({
  item,
  index,
  destination,
  onNavigate,
}: {
  item: CraftCategory;
  index: number;
  destination: string;
  onNavigate: (e: MouseEvent<HTMLAnchorElement>, href: string) => void;
}) {
  const shouldReduceMotion = useReducedMotion();

  const motionProps = {
    initial: shouldReduceMotion ? undefined : { y: 14 },
    whileInView: { y: 0 },
    viewport: { once: true, amount: 0.05 },
    transition: {
      duration: 0.45,
      delay: shouldReduceMotion ? 0 : index * 0.06,
      ease: [0.22, 1, 0.36, 1] as const,
    },
  };

  if (item.variant === "textile-label") {
    return (
      <motion.article
        {...motionProps}
        className={`${item.spanClass} group relative border border-dashed border-[#813a27]/55 bg-[#faf7f1] p-3.5 sm:p-4`}
      >
        <Link
          href={destination}
          onClick={(e) => onNavigate(e, destination)}
          className="grid h-full grid-cols-1 gap-4 text-inherit no-underline sm:grid-cols-12"
        >
          <div className="relative aspect-[16/11] overflow-hidden bg-[#e5d5bc] sm:col-span-7 sm:aspect-auto sm:min-h-[260px]">
            <Image
              src={item.imageSrc}
              alt={item.imageAlt}
              fill
              unoptimized
              sizes="(max-width: 768px) 100vw, 520px"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          </div>
          <div className="flex flex-col justify-between py-2 pr-1 sm:col-span-5">
            <div>
              <span className="karigar-landing-kicker inline-block border border-[#c9baa4] px-2.5 py-0.5">
                {item.note}
              </span>
              <h3 className="karigar-landing-heading mt-3 text-[1.95rem] leading-[1.02] text-[#272820]">
                {item.title}
              </h3>
              <p className="mt-2.5 text-[0.875rem] leading-[1.6] text-[#575346]">
                {item.subtitle}
              </p>
            </div>
            <div className="mt-6 flex items-center gap-2 text-[#813a27]">
              <span className="h-px flex-1 border-t border-dashed border-[#813a27]/55" />
              <span className="karigar-landing-note text-[1.05rem] text-[#813a27] group-hover:underline">
                handwoven →
              </span>
            </div>
          </div>
        </Link>
      </motion.article>
    );
  }

  if (item.variant === "signboard") {
    return (
      <motion.article
        {...motionProps}
        className={`${item.spanClass} group relative border border-[#c9baa4] bg-[#813a27] p-4 text-[#f5f0e6]`}
      >
        <Link
          href={destination}
          onClick={(e) => onNavigate(e, destination)}
          className="flex h-full flex-col justify-between border border-[#f5f0e6]/30 p-3 text-inherit no-underline"
        >
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#272820]/20">
            <Image
              src={item.imageSrc}
              alt={item.imageAlt}
              fill
              unoptimized
              sizes="(max-width: 768px) 100vw, 420px"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          </div>
          <div className="mt-4">
            <span className="text-[0.7rem] font-bold tracking-[0.16em] text-[#e5d5bc] uppercase">
              {item.note}
            </span>
            <h3 className="karigar-landing-heading mt-1 text-[1.8rem] leading-[1.04] text-[#f5f0e6] group-hover:underline">
              {item.title}
            </h3>
            <p className="mt-2 text-[0.85rem] leading-[1.55] text-[#f5f0e6]/90">
              {item.subtitle}
            </p>
          </div>
        </Link>
      </motion.article>
    );
  }

  if (item.variant === "jharokha") {
    return (
      <motion.article
        {...motionProps}
        className={`${item.spanClass} group flex flex-col border border-[#c9baa4] bg-[#4c543a] p-4 text-[#f5f0e6]`}
      >
        <Link
          href={destination}
          onClick={(e) => onNavigate(e, destination)}
          className="flex h-full flex-col text-inherit no-underline"
        >
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-t-[999px] border-2 border-[#f5f0e6]/40 bg-[#272820]/20">
            <Image
              src={item.imageSrc}
              alt={item.imageAlt}
              fill
              unoptimized
              sizes="(max-width: 768px) 100vw, 340px"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
          </div>
          <div className="mt-4 flex flex-1 flex-col justify-between text-center">
            <div>
              <span className="text-[0.7rem] font-bold tracking-[0.16em] text-[#e5d5bc] uppercase">
                {item.note}
              </span>
              <h3 className="karigar-landing-heading mt-1 text-[1.7rem] leading-[1.05] text-[#f5f0e6] group-hover:underline">
                {item.title}
              </h3>
            </div>
            <p className="mt-2 text-[0.85rem] leading-[1.55] text-[#f5f0e6]/88">
              {item.subtitle}
            </p>
          </div>
        </Link>
      </motion.article>
    );
  }

  if (item.variant === "brass-folio") {
    return (
      <motion.article
        {...motionProps}
        className={`${item.spanClass} group flex flex-col justify-between border border-[#ac8956] bg-[#faf7f1] p-3.5`}
      >
        <Link
          href={destination}
          onClick={(e) => onNavigate(e, destination)}
          className="flex h-full flex-col justify-between text-inherit no-underline"
        >
          <div className="border border-[#ac8956]/60 p-2.5">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#e5d5bc]">
              <Image
                src={item.imageSrc}
                alt={item.imageAlt}
                fill
                unoptimized
                sizes="(max-width: 768px) 100vw, 340px"
                className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
              />
            </div>
          </div>
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <span className="karigar-landing-kicker">{item.note}</span>
              <span className="h-2.5 w-2.5 rotate-45 border border-[#ac8956]" />
            </div>
            <h3 className="karigar-landing-heading mt-1.5 text-[1.7rem] leading-[1.05] text-[#272820] group-hover:underline">
              {item.title}
            </h3>
            <p className="mt-2 text-[0.85rem] leading-[1.55] text-[#575346]">
              {item.subtitle}
            </p>
          </div>
        </Link>
      </motion.article>
    );
  }

  return (
    <motion.article
      {...motionProps}
      className={`${item.spanClass} group flex flex-col justify-between border border-[#c9baa4] bg-[#faf7f1] p-3.5`}
    >
      <Link
        href={destination}
        onClick={(e) => onNavigate(e, destination)}
        className="flex h-full flex-col justify-between text-inherit no-underline"
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden border border-[#a65339]/45 bg-[#e5d5bc]">
          <Image
            src={item.imageSrc}
            alt={item.imageAlt}
            fill
            unoptimized
            sizes="(max-width: 768px) 100vw, 340px"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        </div>
        <div className="mt-4 border-t border-dashed border-[#c9baa4] pt-3">
          <span className="karigar-landing-note text-[1.05rem] leading-none text-[#813a27]">
            {item.note}
          </span>
          <h3 className="karigar-landing-heading mt-1 text-[1.7rem] leading-[1.05] text-[#272820] group-hover:underline">
            {item.title}
          </h3>
          <p className="mt-2 text-[0.85rem] leading-[1.55] text-[#575346]">
            {item.subtitle}
          </p>
        </div>
      </Link>
    </motion.article>
  );
}

export function CraftDiscovery({
  availableCrafts,
}: {
  availableCrafts: string[];
}) {
  const shouldReduceMotion = useReducedMotion();
  const { navigateToApp } = useLandingTransition();

  const resolveDestination = (item: CraftCategory): string => {
    if (item.craftSlug && availableCrafts.includes(item.craftSlug)) {
      return `/shop?craft=${encodeURIComponent(item.craftSlug)}`;
    }
    return item.fallbackHref;
  };

  const handleNavigate = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    navigateToApp(href);
  };

  return (
    <section
      id="crafts"
      className="karigar-landing-paper relative bg-[#ece2d0] px-5 pt-20 pb-24 sm:px-8 sm:pt-24 sm:pb-28"
    >
      <motion.div
        initial={shouldReduceMotion ? undefined : { y: 14 }}
        whileInView={{ y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-3xl text-center"
      >
        <p className="karigar-landing-kicker mb-2">Living craft traditions</p>
        <h2
          className="karigar-landing-heading text-[#813a27]"
          style={{
            fontSize: "clamp(2.5rem, 5.4vw, 4.35rem)",
            lineHeight: 0.96,
          }}
        >
          Many traditions.
          <br />
          Countless stories.
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-[0.98rem] leading-[1.65] text-[#575346] sm:text-[1.04rem]">
          Explore the materials, techniques, and people that make every
          handcrafted creation distinct.
        </p>
      </motion.div>

      <div className="mx-auto mt-12 grid max-w-5xl grid-cols-1 gap-6 sm:mt-14 md:grid-cols-12 md:gap-6">
        {CRAFT_CATEGORIES.map((item, idx) => (
          <CraftCard
            key={item.title}
            item={item}
            index={idx}
            destination={resolveDestination(item)}
            onNavigate={handleNavigate}
          />
        ))}
      </div>
    </section>
  );
}
