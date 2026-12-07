"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";

const COLLAGE_ITEMS = [
  {
    src: "/landing/images/collage-practice.jpg",
    alt: "Handloom weaver working intricate threads at a wooden loom",
    caption: "Years of practice",
    rotationClass: "-rotate-2",
    offsetClass: "md:mt-4",
    arrowPath: "M24,4 C14,18 14,34 28,46",
    arrowHead: "M21,44 L29,47 L28,38",
  },
  {
    src: "/landing/images/collage-detail.jpg",
    alt: "Macro detail of silver needle, crimson thread, and traditional Indian embroidery",
    caption: "Care in every detail",
    rotationClass: "rotate-1",
    offsetClass: "md:mt-14",
    arrowPath: "M26,4 C34,18 32,34 22,46",
    arrowHead: "M21,38 L21,47 L29,44",
  },
  {
    src: "/landing/images/collage-creation.jpg",
    alt: "Freshly hand-thrown earthen clay vessel resting on a traditional wheel",
    caption: "A creation with its own story",
    rotationClass: "rotate-2",
    offsetClass: "md:mt-2",
    arrowPath: "M20,4 C28,18 28,34 18,46",
    arrowHead: "M17,38 L17,47 L25,44",
  },
];

export function ArtisanPhotoCollage() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div id="makers" className="mx-auto mt-14 max-w-5xl px-4 sm:mt-16 md:mt-20">
      <div className="grid grid-cols-1 items-start gap-12 sm:grid-cols-3 sm:gap-6 md:gap-8">
        {COLLAGE_ITEMS.map((item, idx) => (
          <motion.figure
            key={item.caption}
            initial={shouldReduceMotion ? undefined : { y: 16 }}
            whileInView={{ y: 0 }}
            viewport={{ once: true, amount: 0.05 }}
            transition={{
              duration: 0.5,
              delay: shouldReduceMotion ? 0 : idx * 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={`flex flex-col items-center ${item.offsetClass}`}
          >
            {/* Editorial italic annotation badge + curved dotted ink arrow */}
            <div className="mb-1 flex flex-col items-center">
              <figcaption className="karigar-landing-note border border-[#c9baa4] bg-[#faf7f1] px-4 py-1 text-[1.22rem] leading-tight text-[#272820] sm:text-[1.32rem]">
                {item.caption}
              </figcaption>
              <svg
                width="48"
                height="50"
                viewBox="0 0 48 50"
                fill="none"
                aria-hidden="true"
                className="-mb-1 text-[#813a27]"
              >
                <path
                  d={item.arrowPath}
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeDasharray="3.5 3.5"
                  strokeLinecap="round"
                />
                <path
                  d={item.arrowHead}
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* Tilted Framed Photographic Card */}
            <div
              className={`w-full max-w-[280px] border border-[#c9baa4] bg-[#faf7f1] p-2.5 pb-6 transition-transform duration-300 hover:rotate-0 sm:max-w-none sm:p-3 sm:pb-7 ${item.rotationClass}`}
            >
              <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#e5d5bc]">
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  unoptimized
                  sizes="(max-width: 640px) 280px, 320px"
                  className="object-cover"
                />
              </div>
            </div>
          </motion.figure>
        ))}
      </div>
    </div>
  );
}
