"use client";

import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { translate } from "@/lib/discovery";

const tracks = ["wheel-room", "loom-room", "evening-room"] as const;
const cueSections = ["arrival", "journal", "communication"] as const;
type SoundSession = {
  context: AudioContext;
  cancel: AbortController;
  gains: GainNode[];
  active: number;
};

export function AtelierSound({ locale }: { locale: Locale }) {
  const t = translate(locale);
  const current = useRef<SoundSession | null>(null);
  const [state, setState] = useState<"off" | "loading" | "on" | "unavailable">(
    "off",
  );

  useEffect(() => {
    let raf = 0;
    function cue() {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const audio = current.current;
        if (!audio?.gains.length || document.hidden) return;
        const chapter = cueSections.findLastIndex(
          (id) =>
            (document.getElementById(id)?.getBoundingClientRect().top ??
              Infinity) <
            innerHeight * 0.48,
        );
        const index = Math.max(0, chapter);
        if (index === audio.active) return;
        audio.active = index;
        const time = audio.context.currentTime;
        audio.gains.forEach((node, position) => {
          if (typeof node.gain.cancelAndHoldAtTime === "function")
            node.gain.cancelAndHoldAtTime(time);
          else {
            const level = node.gain.value;
            node.gain.cancelScheduledValues(time);
            node.gain.setValueAtTime(level, time);
          }
          node.gain.linearRampToValueAtTime(
            index === position ? 0.74 : 0,
            time + 0.7,
          );
        });
      });
    }
    function visibility() {
      const audio = current.current;
      if (!audio) return;
      void (
        document.hidden ? audio.context.suspend() : audio.context.resume()
      ).catch(() => {});
      if (!document.hidden) cue();
    }
    window.addEventListener("scroll", cue, { passive: true });
    document.addEventListener("visibilitychange", visibility);
    return () => {
      current.current?.cancel.abort();
      void current.current?.context.close().catch(() => {});
      current.current = null;
      window.removeEventListener("scroll", cue);
      document.removeEventListener("visibilitychange", visibility);
      cancelAnimationFrame(raf);
    };
  }, []);

  async function toggle() {
    if (current.current) {
      const audio = current.current;
      current.current = null;
      audio.cancel.abort();
      await audio.context.close().catch(() => {});
      if (!current.current) setState("off");
      return;
    }
    if (!window.AudioContext) {
      setState("unavailable");
      return;
    }
    const audio: SoundSession = {
      context: new AudioContext(),
      cancel: new AbortController(),
      gains: [],
      active: 0,
    };
    current.current = audio;
    setState("loading");
    try {
      await audio.context.resume();
      const samples = await Promise.all(
        tracks.map(async (id) => {
          const file = await fetch("/assets/audio/" + id + ".mp3", {
            signal: audio.cancel.signal,
          });
          if (!file.ok) throw new Error("Audio sample missing");
          return audio.context.decodeAudioData(await file.arrayBuffer());
        }),
      );
      if (current.current !== audio) return;
      audio.active = Math.max(
        0,
        cueSections.findLastIndex(
          (id) =>
            (document.getElementById(id)?.getBoundingClientRect().top ??
              -Infinity) <
            innerHeight * 0.48,
        ),
      );
      audio.gains = samples.map((buffer, index) => {
        const source = audio.context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const gain = audio.context.createGain();
        gain.gain.value = index === audio.active ? 0.74 : 0;
        source.connect(gain).connect(audio.context.destination);
        source.start(0, 0.7);
        return gain;
      });
      setState("on");
    } catch {
      if (current.current !== audio) return;
      current.current = null;
      audio.cancel.abort();
      await audio.context.close().catch(() => {});
      setState("unavailable");
    }
  }
  return (
    <div className="atelier-sound">
      <button
        type="button"
        aria-pressed={state === "on"}
        onClick={() => void toggle()}
      >
        {state === "on"
          ? t("Turn ambience off", "ध्वनि बंद करें")
          : state === "loading"
            ? t("Cancel audio", "ध्वनि रोकें")
            : t("Listen to workshop ambience", "कार्यशाला की ध्वनि सुनें")}
      </button>
      {state === "on" && (
        <span>{t("Workshop-inspired sound", "कार्यशाला से प्रेरित ध्वनि")}</span>
      )}
      {state === "unavailable" && (
        <span role="status">{t("Ambience unavailable", "ध्वनि उपलब्ध नहीं")}</span>
      )}
    </div>
  );
}
