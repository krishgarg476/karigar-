"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";

export function acceptsAmbientMotion() {
  const connection = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;
  return (
    !matchMedia("(prefers-reduced-motion: reduce)").matches &&
    !connection?.saveData &&
    !["slow-2g", "2g"].includes(connection?.effectiveType ?? "")
  );
}

let foreground: HTMLVideoElement | undefined;

type FilmProps = {
  clip: string;
  locale: Locale;
  title: string;
  ambient?: boolean;
  widescreenOnly?: boolean;
  loop?: boolean;
  decorative?: boolean;
};

export function AtelierFilm({
  clip,
  locale,
  title,
  ambient = false,
  widescreenOnly = false,
  loop = false,
  decorative = false,
}: FilmProps) {
  const t = translate(locale);
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const userPaused = useRef(false);
  const finished = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [seen, setSeen] = useState(false);
  const [failed, setFailed] = useState(false);
  const source = "/assets/videos/web/" + clip;

  function start(film: HTMLVideoElement, explicit: boolean) {
    if (foreground && foreground !== film) {
      const bounds = foreground.getBoundingClientRect();
      const visibleHeight =
        Math.min(innerHeight, bounds.bottom) - Math.max(0, bounds.top);
      if (
        !explicit &&
        !foreground.paused &&
        visibleHeight > bounds.height * 0.35
      )
        return;
      foreground.pause();
    }
    foreground = film;
    if (!film.hasAttribute("src")) film.src = source + ".mp4";
    void film.play().catch(() => {
      if (foreground === film && film.paused) foreground = undefined;
      if (explicit && film.error) setFailed(true);
    });
  }

  useEffect(() => {
    const film = video.current;
    const panel = frame.current;
    if (!film || !panel) return;
    let visible = false;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const size = matchMedia("(min-width: 641px)");
    function refresh() {
      if (!film) return;
      if (document.hidden || !visible) film.pause();
      else if (
        ambient &&
        !userPaused.current &&
        !finished.current &&
        acceptsAmbientMotion() &&
        (!widescreenOnly || size.matches)
      )
        start(film, false);
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(
          entry?.isIntersecting && entry.intersectionRatio >= 0.35,
        );
        refresh();
      },
      { threshold: [0, 0.35] },
    );
    observer.observe(panel);
    document.addEventListener("visibilitychange", refresh);
    const preferences = () => {
      if (reduced.matches || (widescreenOnly && !size.matches)) film.pause();
      else refresh();
    };
    reduced.addEventListener("change", preferences);
    size.addEventListener("change", preferences);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", refresh);
      reduced.removeEventListener("change", preferences);
      size.removeEventListener("change", preferences);
      film.pause();
      if (foreground === film) foreground = undefined;
    };
    // A chapter's source and playback policy are stable until navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, ambient, widescreenOnly]);

  return (
    <div
      ref={frame}
      className={"atelier-film" + (decorative ? " atelier-film-ambient" : "")}
      data-seen={seen}
    >
      {!decorative && (
        <Image
          className="film-poster"
          src={source + ".webp"}
          width={960}
          height={540}
          alt=""
          unoptimized
        />
      )}
      <video
        ref={video}
        muted
        playsInline
        preload="none"
        loop={loop}
        aria-hidden="true"
        onPlaying={() => {
          setPlaying(true);
          setSeen(true);
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          finished.current = true;
        }}
        onError={() => {
          setPlaying(false);
          setSeen(false);
          setFailed(true);
        }}
      />
      <button
        type="button"
        className="film-control"
        aria-label={
          (playing ? t("Pause", "रोकें") : t("Play", "चलाएँ")) + " · " + title
        }
        onClick={() => {
          const film = video.current;
          if (!film) return;
          if (!film.paused) {
            userPaused.current = true;
            film.pause();
          } else {
            userPaused.current = false;
            if (failed) {
              film.removeAttribute("src");
              film.load();
              setFailed(false);
            }
            start(film, true);
          }
        }}
      >
        <span aria-hidden="true">{playing ? "Ⅱ" : "▷"}</span>{" "}
        <span>
          {playing ? t("Pause film", "फ़िल्म रोकें") : t("Play film", "फ़िल्म चलाएँ")}
        </span>
      </button>
      {failed && (
        <span className="sr-only" role="status">
          {t(
            "Film unavailable. Try playing again.",
            "फ़िल्म उपलब्ध नहीं। फिर चलाकर देखें।",
          )}
        </span>
      )}
    </div>
  );
}
