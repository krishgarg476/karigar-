"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArtisanPhotoCollage } from "./ArtisanPhotoCollage";

export function EditorialStatement() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      id="statement"
      className="karigar-landing-paper relative bg-[#f5f0e6] px-5 pt-10 pb-24 sm:px-8 sm:pt-14 sm:pb-28 md:pb-32"
    >
      {/* Subtle block-print dotted border ornament */}
      <div
        aria-hidden="true"
        className="mx-auto mb-14 flex max-w-4xl items-center justify-center gap-3 opacity-60"
      >
        <span className="h-px flex-1 border-t border-dashed border-[#c9baa4]" />
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 2L14.8 9.2L22 12L14.8 14.8L12 22L9.2 14.8L2 12L9.2 9.2L12 2Z"
            fill="#813a27"
            fillOpacity="0.6"
          />
        </svg>
        <span className="h-px flex-1 border-t border-dashed border-[#c9baa4]" />
      </div>

      <motion.div
        initial={shouldReduceMotion ? undefined : { y: 14 }}
        whileInView={{ y: 0 }}
        viewport={{ once: true, amount: 0.05 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-5xl text-center"
      >
        <h2
          className="karigar-landing-heading text-[#813a27]"
          style={{
            fontSize: "clamp(3.25rem, 8.2vw, 7.2rem)",
            lineHeight: 0.9,
          }}
        >
          Not just
          <br />
          an object.
        </h2>

        <div className="mt-5 flex justify-center sm:mt-6">
          <span className="karigar-landing-stamp karigar-landing-note inline-block -rotate-1 px-5 py-2 text-[1.25rem] sm:px-7 sm:py-2.5 sm:text-[1.55rem]">
            A story made by hand.
          </span>
        </div>
      </motion.div>

      <ArtisanPhotoCollage />
    </section>
  );
}
