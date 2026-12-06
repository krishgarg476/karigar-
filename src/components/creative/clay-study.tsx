"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";
import { acceptsAmbientMotion } from "./film";

const count = 48;
const frameSource = (index: number) =>
  "/assets/sequences/clay/scroll/frame-" +
  String(index).padStart(3, "0") +
  ".webp";

const stages = [
  {
    frame: 0,
    title: ["Centre the clay", "मिट्टी को बीच में रखें"],
    description: [
      "A rounded mound turns close to the centre of the wheel.",
      "मिट्टी चाक के बीच में गोल आकार में घूमती है।",
    ],
  },
  {
    frame: 13,
    title: ["Raise the wall", "दीवार उठाएँ"],
    description: [
      "Hands guide the wet wall upward as the body starts to widen.",
      "हाथ गीली मिट्टी की दीवार उठाते हैं और पात्र चौड़ा होने लगता है।",
    ],
  },
  {
    frame: 26,
    title: ["Shape the shoulder", "कंधे को आकार दें"],
    description: [
      "The full shoulder turns inward toward a narrower neck.",
      "चौड़ा कंधा भीतर मुड़कर संकरी गर्दन से मिलता है।",
    ],
  },
  {
    frame: 42,
    title: ["Define the lip", "मुँह का किनारा बनाएँ"],
    description: [
      "The hands release a finished profile. The clay shown is still wet.",
      "हाथ बने हुए पात्र को छोड़ते हैं। मिट्टी अभी गीली है।",
    ],
  },
] as const;

export function ClayStudy({ locale }: { locale: Locale }) {
  const t = translate(locale);
  const index = locale === "hi" ? 1 : 0;
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const section = root.current;
    const display = canvas.current;
    const context = display?.getContext("2d");
    if (!section || !display || !context) return;
    const desktop = matchMedia("(min-width: 900px) and (min-height: 650px)");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let dispose: (() => void) | undefined;
    let reset: IntersectionObserver | undefined;
    let revision = 0;

    async function prepare(run: number) {
      if (!section || !display || !context) return;
      const [{ gsap }, { ScrollTrigger }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
      ]);
      if (run !== revision) return;
      const frames = new Map<number, HTMLImageElement>();
      let desired = 0;
      const draw = () => {
        for (let distance = 0; distance < count; distance++) {
          const image =
            frames.get(desired - distance) ?? frames.get(desired + distance);
          if (image && context) {
            context.drawImage(image, 0, 0, 720, 406);
            return;
          }
        }
      };
      const first = new window.Image();
      first.src = frameSource(0);
      try {
        await first.decode();
      } catch {
        return;
      }
      if (run !== revision || !section) return;
      frames.set(0, first);
      draw();
      section.dataset.scrub = "ready";
      section.dataset.step = "0";
      gsap.registerPlugin(ScrollTrigger);
      const trigger = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        onUpdate: ({ progress }) => {
          desired = Math.round(progress * (count - 1));
          section.dataset.frame = String(desired);
          section.dataset.step = String(
            stages.findLastIndex(({ frame }) => frame <= desired),
          );
          draw();
        },
      });
      dispose = () => {
        trigger.kill();
        delete section.dataset.scrub;
        delete section.dataset.frame;
        delete section.dataset.step;
      };
      const order = Array.from({ length: count - 1 }, (_, i) => i + 1).sort(
        (a, b) => {
          const priority = (value: number) =>
            value % 4 === 0 ? 0 : value % 2 === 0 ? 1 : 2;
          return priority(a) - priority(b);
        },
      );
      let next = 0;
      async function load() {
        while (run === revision && next < order.length) {
          const frame = order[next++];
          const image = new window.Image();
          image.src = frameSource(frame);
          try {
            await image.decode();
          } catch {
            continue;
          }
          if (run !== revision) return;
          frames.set(frame, image);
          draw();
        }
      }
      void Promise.all([load(), load(), load(), load()]);
    }

    function refresh() {
      revision++;
      reset?.disconnect();
      dispose?.();
      if (!section || !desktop.matches || !acceptsAmbientMotion()) return;
      reset = new IntersectionObserver(
        ([entry], observer) => {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          void prepare(revision).catch(() => {
            // Leave the four captions and stills available if the renderer fails.
            dispose?.();
          });
        },
        { rootMargin: "50% 0px" },
      );
      reset.observe(section);
    }
    refresh();
    desktop.addEventListener("change", refresh);
    reduce.addEventListener("change", refresh);
    return () => {
      revision++;
      reset?.disconnect();
      dispose?.();
      desktop.removeEventListener("change", refresh);
      reduce.removeEventListener("change", refresh);
    };
  }, []);

  return (
    <div ref={root} className="clay-study" data-step="0">
      <div className="clay-scroll-stage" aria-hidden="true">
        <canvas width={720} height={406} ref={canvas} />
        <div className="clay-track-captions">
          {stages.map(({ title, description }, number) => (
            <div key={title[0]} data-clay-caption={number}>
              <strong>{title[index]}</strong>
              <p>{description[index]}</p>
            </div>
          ))}
        </div>
      </div>
      <ol
        className="clay-fallback"
        aria-label={t(
          "Four stages of shaping clay",
          "मिट्टी को आकार देने के चार चरण",
        )}
      >
        {stages.map(({ frame, title, description }) => (
          <li key={frame}>
            <figure>
              <Image
                src={frameSource(frame)}
                width={720}
                height={406}
                alt={title[index]}
                unoptimized
              />
              <figcaption>
                <strong>{title[index]}</strong>
                <br />
                {description[index]}
              </figcaption>
            </figure>
          </li>
        ))}
      </ol>
    </div>
  );
}
