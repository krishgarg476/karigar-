"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { Locale } from "@/lib/i18n";
import { translate } from "@/lib/discovery";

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

const motionChange = "karigar-film-motion";
let pausedByVisitor = false;
let foreground: HTMLVideoElement | undefined;
const nextFilm = "karigar-next-film";

export function FilmMotionControl({ locale }: { locale: Locale }) {
  const [paused, setPaused] = useState(false);
  const t = translate(locale);
  return (
    <button
      type="button"
      className="film-motion-toggle editorial-link"
      aria-pressed={paused}
      onClick={() => {
        pausedByVisitor = !pausedByVisitor;
        setPaused(pausedByVisitor);
        window.dispatchEvent(new Event(motionChange));
      }}
    >
      {paused
        ? t("Resume motion", "दृश्य फिर चलाएँ")
        : t("Pause motion", "दृश्य रोकें")}
    </button>
  );
}

export function AtelierFilm({
  clip,
  decorative = false,
  loop = false,
  scrub = false,
}: {
  clip: string;
  decorative?: boolean;
  loop?: boolean;
  scrub?: boolean;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [seen, setSeen] = useState(false);
  const source = "/assets/videos/web/" + clip;
  useEffect(() => {
    const film = video.current;
    const panel = frame.current;
    if (!film || !panel) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let done = false;
    let raf = 0;
    let playbackAttempt = 0;
    const allow = () =>
      visible && !document.hidden && !pausedByVisitor && acceptsAmbientMotion();
    const rewind = () => {
      if (film.readyState > 0) film.currentTime = 0;
      setSeen(false);
    };
    function advance() {
      if (!film || !panel || !allow() || !film.duration) return;
      const group =
        panel.closest(".material-films")?.getBoundingClientRect() ??
        panel.getBoundingClientRect();
      const from = innerHeight * 0.88;
      const length = group.height + innerHeight * 0.36;
      const progress = Math.max(0, Math.min(1, (from - group.top) / length));
      film.currentTime = Math.max(
        0,
        Math.min(
          film.duration - 0.04,
          (Math.round(progress * 40) / 40) * film.duration,
        ),
      );
    }
    const seek = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(advance);
    };
    function release() {
      if (!film) return;
      // An offscreen pause can reject a pending play after the next observer event.
      // Ignore that older rejection so the video can start again on re-entry.
      playbackAttempt++;
      film.pause();
      if (foreground === film) {
        foreground = undefined;
        queueMicrotask(() => window.dispatchEvent(new Event(nextFilm)));
      }
    }
    function refresh() {
      if (!film || !allow()) {
        release();
        return;
      }
      if (scrub) {
        if (!film.hasAttribute("src")) film.src = source + ".mp4";
        seek();
        return;
      }
      if (done || foreground) return;
      foreground = film;
      if (!film.hasAttribute("src")) film.src = source + ".mp4";
      const attempt = ++playbackAttempt;
      void film.play().catch(() => {
        if (attempt !== playbackAttempt) return;
        done = true;
        release();
      });
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        const appeared = Boolean(
          entry?.isIntersecting && entry.intersectionRatio >= 0.3,
        );
        if (visible && !appeared) {
          done = false;
          release();
          rewind();
        }
        visible = appeared;
        refresh();
      },
      { threshold: [0, 0.3] },
    );
    const finish = () => {
      done = true;
      release();
    };
    observer.observe(panel);
    film.addEventListener("ended", finish);
    film.addEventListener("loadedmetadata", seek);
    document.addEventListener("visibilitychange", refresh);
    reduce.addEventListener("change", refresh);
    window.addEventListener(motionChange, refresh);
    window.addEventListener(nextFilm, refresh);
    if (scrub) window.addEventListener("scroll", seek, { passive: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
      film.removeEventListener("ended", finish);
      film.removeEventListener("loadedmetadata", seek);
      document.removeEventListener("visibilitychange", refresh);
      reduce.removeEventListener("change", refresh);
      window.removeEventListener(motionChange, refresh);
      window.removeEventListener(nextFilm, refresh);
      window.removeEventListener("scroll", seek);
      release();
    };
  }, [source, scrub]);
  return (
    <div
      ref={frame}
      className={"atelier-film" + (decorative ? " atelier-film-ambient" : "")}
      data-seen={seen}
      data-scroll-film={scrub}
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
        preload={scrub ? "auto" : "none"}
        loop={loop}
        aria-hidden="true"
        onPlaying={() => setSeen(true)}
        onSeeked={() => {
          if (scrub) setSeen(true);
        }}
        onError={() => setSeen(false)}
      />
    </div>
  );
}
