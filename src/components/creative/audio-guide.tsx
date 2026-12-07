"use client";

import { useEffect, useRef, useState } from "react";

export function AudioGuide({
  text,
  language,
  hindi = false,
}: {
  text: string;
  language: "en" | "hi";
  hindi?: boolean;
}) {
  const line = useRef<SpeechSynthesisUtterance>(null);
  const [state, setState] = useState<
    "idle" | "playing" | "paused" | "unavailable"
  >("idle");
  useEffect(
    () => () => {
      if (line.current) window.speechSynthesis?.cancel();
    },
    [],
  );
  function start() {
    const synth = window.speechSynthesis;
    if (!synth) {
      setState("unavailable");
      return;
    }
    const voice = synth
      .getVoices()
      .find(
        (voice) =>
          voice.localService &&
          voice.lang.toLowerCase().split("-")[0] === language,
      );
    if (!voice) {
      setState("unavailable");
      return;
    }
    const next = new SpeechSynthesisUtterance(text);
    next.voice = voice;
    next.lang = voice.lang;
    next.rate = 0.94;
    next.onend = () => {
      if (line.current === next) {
        line.current = null;
        setState("idle");
      }
    };
    next.onerror = () => {
      if (line.current === next) {
        line.current = null;
        setState("unavailable");
      }
    };
    line.current = next;
    setState("playing");
    synth.speak(next);
  }
  return (
    <div className="artwork-audio-guide">
      {state === "playing" ? (
        <button
          type="button"
          className="editorial-link"
          onClick={() => {
            window.speechSynthesis.pause();
            setState("paused");
          }}
        >
          {hindi ? "सुनना रोकें" : "Pause narration"}
        </button>
      ) : state === "paused" ? (
        <button
          type="button"
          className="editorial-link"
          onClick={() => {
            window.speechSynthesis.resume();
            setState("playing");
          }}
        >
          {hindi ? "सुनना जारी रखें" : "Resume narration"}
        </button>
      ) : (
        <button type="button" className="editorial-link" onClick={start}>
          {hindi ? "विवरण सुनें" : "Listen to this artwork"}
        </button>
      )}
      {(state === "playing" || state === "paused") && (
        <button
          type="button"
          className="editorial-link"
          onClick={() => {
            line.current = null;
            window.speechSynthesis.cancel();
            setState("idle");
          }}
        >
          {hindi ? "बंद करें" : "Stop"}
        </button>
      )}
      <small>
        {hindi ? "उपकरण पर बनी आवाज़" : "Synthesized narration on your device"}
      </small>
      {state === "unavailable" && (
        <p role="status">
          {hindi
            ? "इस भाषा की आवाज़ उपलब्ध नहीं है। विवरण ऊपर पढ़ें।"
            : "An installed voice for this language is unavailable. The written description is above."}
        </p>
      )}
    </div>
  );
}
