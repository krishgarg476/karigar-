"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";

export interface ArchitecturalDiscoveryCardProps {
  title: string;
  description: string;
  actionLabel: string;
  href: string;
  imageSrc: string;
  imageAlt: string;
  bgColor: string;
  delayIndex?: number;
}

export function ArchitecturalDiscoveryCard({
  title,
  description,
  actionLabel,
  href,
  imageSrc,
  imageAlt,
  bgColor,
  delayIndex = 0,
}: ArchitecturalDiscoveryCardProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.article
      initial={shouldReduceMotion ? undefined : { y: 14 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{
        duration: 0.45,
        delay: shouldReduceMotion ? 0 : delayIndex * 0.08,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="group relative flex flex-col transition-transform duration-300 ease-out hover:-translate-y-1"
    >
      <a href={href} className="flex h-full flex-col text-inherit no-underline">
        {/* Indian Jharokha / Stepped Scalloped Arch Crown */}
        <div className="relative w-full leading-none">
          <svg
            viewBox="0 0 360 172"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="block h-auto w-full"
          >
            <path
              d="M0,172 L0,112 Q24,104 34,82 Q58,72 72,46 Q112,40 142,16 Q164,6 180,0 Q196,6 218,16 Q248,40 288,46 Q302,72 326,82 Q336,104 360,112 L360,172 Z"
              fill={bgColor}
            />
            <path
              d="M11,172 L11,119 Q32,111 42,90 Q65,80 79,55 Q116,49 146,26 Q166,16 180,10 Q194,16 214,26 Q244,49 281,55 Q295,80 318,90 Q328,111 349,119 L349,172"
              fill="none"
              stroke="#F5F0E6"
              strokeOpacity="0.28"
              strokeWidth="1.25"
            />
          </svg>

          <div className="pointer-events-none absolute inset-x-0 bottom-[6%] z-10 flex justify-center">
            <div className="relative aspect-square w-[41%] overflow-hidden rounded-full border-2 border-[#f5f0e6]/55 bg-[#272820]/20 ring-1 ring-[#272820]/25">
              <Image
                src={imageSrc}
                alt={imageAlt}
                fill
                unoptimized
                sizes="(max-width: 768px) 160px, 180px"
                className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
            </div>
          </div>
        </div>

        <div
          className="karigar-landing-paper relative -mt-[2px] flex flex-1 flex-col justify-between px-7 pt-5 pb-8 text-center"
          style={{ backgroundColor: bgColor }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-[3.05%] top-0 bottom-[10px] border-x border-b border-[#f5f0e6]/24"
          />

          <div className="relative z-10">
            <h3 className="karigar-landing-heading text-[1.65rem] leading-[1.08] text-[#f5f0e6]">
              {title}
            </h3>
            <p className="mt-3 text-[0.875rem] leading-[1.6] text-[#f5f0e6]/90">
              {description}
            </p>
          </div>

          <div className="relative z-10 mt-6 pt-2">
            <span className="inline-flex items-center gap-1.5 border-b border-[#e5d5bc]/60 pb-0.5 text-[0.75rem] font-bold tracking-[0.08em] text-[#e5d5bc] uppercase transition-colors duration-200 group-hover:border-[#f5f0e6] group-hover:text-[#f5f0e6]">
              {actionLabel}
            </span>
          </div>
        </div>
      </a>
    </motion.article>
  );
}
