"use client";

import { useEffect, useRef, useState } from "react";

let stopCurrentGuide: (() => void) | null = null;

type AudioGuideProps = {
  text: string;
  language: "en" | "hi";
  hindi?: boolean;
  title?: string;
};

export function AudioGuide(props: AudioGuideProps) {
  return (
    <AudioGuidePlayer key={props.language + ":" + props.text} {...props} />
  );
}

function AudioGuidePlayer({
  text,
  language,
  hindi = false,
  title,
}: AudioGuideProps) {
  const line = useRef<SpeechSynthesisUtterance>(null);
  const [state, setState] = useState<
    "idle" | "playing" | "paused" | "unavailable" | "finished"
  >("idle");
  const [progress, setProgress] = useState<number | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [choice, setChoice] = useState("");
  const [speed, setSpeed] = useState(0.94);
  useEffect(
    () => () => {
      if (line.current) {
        line.current = null;
        stopCurrentGuide = null;
        window.speechSynthesis?.cancel();
      }
    },
    [],
  );
  function matchingVoices() {
    return (window.speechSynthesis?.getVoices() ?? []).filter(
      (voice) =>
        voice.localService &&
        voice.lang.toLowerCase().split("-")[0] === language,
    );
  }
  function stop() {
    if (line.current) {
      line.current = null;
      stopCurrentGuide = null;
      window.speechSynthesis.cancel();
    }
    setState("idle");
    setProgress(null);
  }
  function start() {
    const synth = window.speechSynthesis;
    if (!synth) {
      setState("unavailable");
      return;
    }
    const matching = matchingVoices();
    setVoices(matching);
    const voice =
      matching.find((voice) => voice.voiceURI === choice) ?? matching[0];
    if (!voice) {
      setState("unavailable");
      return;
    }
    stopCurrentGuide?.();
    const next = new SpeechSynthesisUtterance(text);
    next.voice = voice;
    next.lang = voice.lang;
    next.rate = speed;
    next.onboundary = ({ charIndex }) => {
      if (line.current === next)
        setProgress(
          Math.min(
            99,
            Math.round((100 * charIndex) / Math.max(1, text.length)),
          ),
        );
    };
    next.onend = () => {
      if (line.current === next) {
        line.current = null;
        stopCurrentGuide = null;
        setProgress(100);
        setState("finished");
      }
    };
    next.onerror = () => {
      if (line.current === next) {
        line.current = null;
        stopCurrentGuide = null;
        setState("unavailable");
      }
    };
    line.current = next;
    stopCurrentGuide = stop;
    setProgress(null);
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
          {title ?? (hindi ? "विवरण सुनें" : "Listen to this artwork")}
        </button>
      )}
      {(state === "playing" || state === "paused") && (
        <>
          <button type="button" className="editorial-link" onClick={stop}>
            {hindi ? "बंद करें" : "Stop"}
          </button>
          <button type="button" className="editorial-link" onClick={start}>
            {hindi ? "फिर से चलाएँ" : "Restart"}
          </button>
        </>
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
      {progress !== null && (
        <progress
          max={100}
          value={progress}
          aria-label={hindi ? "विवरण की प्रगति" : "Narration progress"}
        />
      )}
      <details
        className="narration-settings"
        onToggle={(event) => {
          if (event.currentTarget.open) setVoices(matchingVoices());
        }}
      >
        <summary>
          {hindi
            ? "लिखित विवरण और सुनने के विकल्प"
            : "Transcript and listening settings"}
        </summary>
        <p lang={language}>{text}</p>
        <div className="narration-options">
          <label>
            {hindi ? "अगली बार सुनने की गति" : "Speed on next play"}
            <select
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
            >
              <option value={0.75}>0.75×</option>
              <option value={0.94}>0.94×</option>
              <option value={1}>1×</option>
              <option value={1.25}>1.25×</option>
            </select>
          </label>
          {voices.length > 1 && (
            <label>
              {hindi ? "अगली बार की आवाज़" : "Voice on next play"}
              <select
                value={choice}
                onChange={(event) => setChoice(event.target.value)}
              >
                <option value="">
                  {hindi ? "उपकरण की सामान्य आवाज़" : "Device default"}
                </option>
                {voices.map((voice) => (
                  <option key={voice.voiceURI} value={voice.voiceURI}>
                    {voice.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </details>
    </div>
  );
}
