"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";
import type { ModelName, ModelOptions } from "./scenes/sculptures";
import type { SceneProps } from "./scenes/scene";

const Scene = dynamic<SceneProps & { onLoss: () => void }>(
  () => import("./scenes/scene"),
  {
    ssr: false,
    loading: () => <div className="museum-loading" aria-hidden="true" />,
  },
);

class SceneBoundary extends Component<
  { children: ReactNode; onLoss: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onLoss();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function canStart() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", {
    failIfMajorPerformanceCaveat: false,
  });
  if (!context) return false;
  context.getExtension("WEBGL_lose_context")?.loseContext();
  return true;
}

const radians = (angle: number) => (angle * Math.PI) / 180;

export function ObjectPreview({
  model,
  locale,
  options = {},
  dimensions,
}: {
  model: ModelName;
  locale: Locale;
  options?: ModelOptions;
  dimensions?: string | null;
}) {
  const t = translate(locale);
  const [active, setActive] = useState(false);
  const [failed, setFailed] = useState(false);
  const [rotation, setRotation] = useState(18);
  const [tilt, setTilt] = useState(0);
  const pointer = useRef<{ position: number; rotation: number } | null>(null);
  function onLoss() {
    setFailed(true);
    setActive(false);
  }
  return (
    <section
      className="object-preview"
      aria-label={t("Illustrative 3D preview", "उदाहरणात्मक 3D दृश्य")}
    >
      <div className="scene-toolbar">
        <button
          type="button"
          className="button-link button-link-outline"
          aria-expanded={active}
          onClick={() => {
            if (active) setActive(false);
            else if (canStart()) {
              setFailed(false);
              setActive(true);
            } else onLoss();
          }}
        >
          {active
            ? t("Close 3D preview", "3D दृश्य बंद करें")
            : t("Inspect in 3D", "3D में देखें")}
        </button>
      </div>
      {failed && (
        <p className="creative-status" role="status">
          {t(
            "3D is unavailable here. The artwork photographs and dimensions are available on this page.",
            "यहाँ 3D उपलब्ध नहीं है। चित्र और माप इस पृष्ठ पर उपलब्ध हैं।",
          )}
        </p>
      )}
      {active && (
        <>
          <div
            className="object-stage"
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              pointer.current = { position: event.clientX, rotation };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onLostPointerCapture={() => {
              pointer.current = null;
            }}
            onPointerMove={(event) => {
              const drag = pointer.current;
              if (drag)
                setRotation(
                  (((drag.rotation + (event.clientX - drag.position) * 0.8) %
                    360) +
                    360) %
                    360,
                );
            }}
          >
            <SceneBoundary onLoss={onLoss}>
              <Scene
                variant="object"
                model={model}
                options={options}
                rotation={radians(rotation)}
                tilt={radians(tilt)}
                onLoss={onLoss}
              />
            </SceneBoundary>
          </div>
          <div className="object-controls">
            <label>
              {t("Turn", "घुमाएँ")}{" "}
              <input
                type="range"
                min="0"
                max="360"
                value={rotation}
                onChange={(event) => setRotation(event.target.valueAsNumber)}
              />
            </label>
            <label>
              {t("Tilt", "झुकाएँ")}{" "}
              <input
                type="range"
                min="-25"
                max="25"
                value={tilt}
                onChange={(event) => setTilt(event.target.valueAsNumber)}
              />
            </label>
            <button
              type="button"
              className="editorial-link"
              onClick={() => {
                setRotation(18);
                setTilt(0);
              }}
            >
              {t("Reset view", "दृश्य रीसेट करें")}
            </button>
          </div>
          <p className="creative-status">
            {t(
              "Procedural model · illustrative shape and finish",
              "प्रक्रियात्मक मॉडल · आकार और सतह का उदाहरण",
            )}
            {dimensions && " · " + dimensions}
          </p>
        </>
      )}
    </section>
  );
}

export type GalleryEntry = {
  slug: ModelName;
  name: string;
  description: string;
  listed: boolean;
};

export function GalleryExperience({
  entries,
  locale,
  poster,
}: {
  entries: GalleryEntry[];
  locale: Locale;
  poster: ReactNode;
}) {
  const t = translate(locale);
  const [active, setActive] = useState(false);
  const [failed, setFailed] = useState(false);
  const [progress, setProgress] = useState(0);
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = track.current;
    const windowPanel = section?.querySelector<HTMLElement>(".museum-window");
    if (!active || !section || !windowPanel) return;
    const motion = matchMedia(
      "(min-width: 900px) and (min-height: 650px) and (prefers-reduced-motion: no-preference)",
    );
    let raf = 0;
    const update = () => {
      cancelAnimationFrame(raf);
      if (!motion.matches) return;
      raf = requestAnimationFrame(() => {
        const rect = section.getBoundingClientRect();
        const distance = rect.height - windowPanel.clientHeight;
        if (distance > 0 && rect.bottom > 0 && rect.top < window.innerHeight) {
          const ratio = Math.min(1, Math.max(0, (20 - rect.top) / distance));
          setProgress(Math.round(ratio * 400) / 400);
        }
      });
    };
    document.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [active]);

  function select(value: number) {
    setProgress(value);
    const section = track.current;
    const windowPanel = section?.querySelector(".museum-window");
    if (
      section &&
      windowPanel &&
      matchMedia(
        "(min-width: 900px) and (min-height: 650px) and (prefers-reduced-motion: no-preference)",
      ).matches
    ) {
      const top = section.getBoundingClientRect().top + window.scrollY - 20;
      window.scrollTo({
        top: top + (section.clientHeight - windowPanel.clientHeight) * value,
        behavior: "instant",
      });
    }
  }
  function onLoss() {
    setFailed(true);
    setActive(false);
  }
  const station = Math.min(
    entries.length,
    Math.round(progress * entries.length),
  );
  return (
    <div className="gallery-experience">
      <button
        type="button"
        className="button-link button-link-outline"
        aria-expanded={active}
        onClick={() => {
          if (active) setActive(false);
          else if (canStart()) {
            setFailed(false);
            setProgress(0);
            setActive(true);
          } else onLoss();
        }}
      >
        {active
          ? t("Close living gallery", "जीवंत दीर्घा बंद करें")
          : t("Enter the 3D gallery", "3D दीर्घा में जाएँ")}
      </button>
      {failed && (
        <p role="status" className="creative-status">
          {t(
            "3D is unavailable here. Explore the still and the artwork links below.",
            "यहाँ 3D उपलब्ध नहीं है। नीचे दिया चित्र और कृतियों के लिंक देखें।",
          )}
        </p>
      )}
      <div
        className="gallery-run"
        ref={track}
        data-active={active}
        data-station={station}
      >
        {active ? (
          <div className="museum-window">
            <div className="museum-canvas">
              <SceneBoundary onLoss={onLoss}>
                <Scene variant="gallery" progress={progress} onLoss={onLoss} />
              </SceneBoundary>
            </div>
            <div
              className="museum-navigation"
              role="group"
              aria-label={t("Gallery camera positions", "दीर्घा के कैमरा दृश्य")}
            >
              <button
                type="button"
                aria-pressed={station === 0}
                onClick={() => select(0)}
              >
                {t("Room", "कक्ष")}
              </button>
              {entries.map((entry, index) => (
                <button
                  type="button"
                  key={entry.slug}
                  aria-label={entry.name}
                  aria-pressed={station === index + 1}
                  onClick={() => select((index + 1) / entries.length)}
                >
                  <span aria-hidden="true">{index + 1}</span>
                </button>
              ))}
              <span>
                {entries[station - 1]?.name ?? t("Room view", "कक्ष का दृश्य")}
              </span>
            </div>
          </div>
        ) : (
          poster
        )}
      </div>
      <ol
        className="gallery-labels"
        aria-label={t("Exhibited objects", "प्रदर्शित कृतियाँ")}
      >
        {entries.map((entry) => (
          <li key={entry.slug}>
            <strong>
              {entry.listed ? (
                <Link href={"/shop/" + entry.slug}>{entry.name}</Link>
              ) : (
                entry.name
              )}
            </strong>
            <p>{entry.description}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
