"use client";

import { useEffect, useRef, useState } from "react";
import { voiceLocales, type MessageLanguage } from "@/lib/message-language";

export function ReadAloud({
  text,
  language,
}: {
  text: string;
  language: MessageLanguage;
}) {
  const [notice, setNotice] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const utterance = useRef<SpeechSynthesisUtterance | null>(null);
  useEffect(
    () => () => {
      if (utterance.current && typeof speechSynthesis !== "undefined")
        speechSynthesis.cancel();
    },
    [],
  );
  function play() {
    if (!("speechSynthesis" in window)) {
      setNotice("Read aloud is unavailable in this browser.");
      return;
    }
    if (speaking) {
      speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    if (language === "hi-Latn") {
      setNotice(
        "Read aloud needs a Hindi-script or other translated version of this message.",
      );
      return;
    }
    const locale = voiceLocales[language];
    const voice = speechSynthesis
      .getVoices()
      .find(
        (item) =>
          item.localService &&
          item.lang.toLowerCase().split("-")[0] === locale.split("-")[0],
      );
    if (!voice) {
      setNotice("No installed " + locale + " voice was found.");
      return;
    }
    const line = new SpeechSynthesisUtterance(text);
    line.lang = voice.lang;
    line.voice = voice;
    line.onend = () => setSpeaking(false);
    line.onerror = () => {
      setSpeaking(false);
      setNotice("The installed voice could not play this message.");
    };
    utterance.current = line;
    setNotice("");
    setSpeaking(true);
    speechSynthesis.speak(line);
  }
  return (
    <span>
      <button type="button" className="message-text-button" onClick={play}>
        {speaking ? "Stop reading" : "Read aloud"}
      </button>
      {notice && <small role="status"> {notice}</small>}
    </span>
  );
}

export function VoiceRecorder({
  onRecording,
  disabled,
}: {
  onRecording: (file: File) => void;
  disabled: boolean;
}) {
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const active = useRef(true);
  const [state, setState] = useState<"idle" | "requesting" | "recording">(
    "idle",
  );
  const [notice, setNotice] = useState("");
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      if (timer.current) clearTimeout(timer.current);
      for (const track of stream.current?.getTracks() ?? []) track.stop();
    };
  }, []);
  async function toggle() {
    if (state === "recording") {
      if (recorder.current?.state === "recording") recorder.current.stop();
      return;
    }
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setNotice(
        "Microphone recording is unavailable. You can attach an audio file.",
      );
      return;
    }
    setNotice("");
    setState("requesting");
    try {
      const input = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!active.current) {
        input.getTracks().forEach((track) => track.stop());
        return;
      }
      stream.current = input;
      const choices = [
        "audio/webm;codecs=opus",
        "audio/ogg;codecs=opus",
        "audio/mp4",
      ];
      const mimeType = choices.find((value) =>
        MediaRecorder.isTypeSupported(value),
      );
      if (!mimeType) throw new Error("No compatible audio format");
      const chunks: Blob[] = [];
      const device = new MediaRecorder(input, {
        mimeType,
        audioBitsPerSecond: 32000,
      });
      recorder.current = device;
      device.ondataavailable = ({ data }) => {
        if (data.size) chunks.push(data);
      };
      device.onstop = () => {
        if (timer.current) clearTimeout(timer.current);
        input.getTracks().forEach((track) => track.stop());
        if (!active.current) return;
        setState("idle");
        if (!chunks.length) {
          setNotice("No audio was captured.");
          return;
        }
        onRecording(
          new File(chunks, "Voice message", { type: device.mimeType }),
        );
      };
      device.onerror = () => {
        input.getTracks().forEach((track) => track.stop());
        if (active.current) {
          setState("idle");
          setNotice("Recording failed. Try again or attach an audio file.");
        }
      };
      device.start();
      setState("recording");
      timer.current = setTimeout(() => {
        if (device.state === "recording") device.stop();
      }, 60000);
    } catch (error) {
      stream.current?.getTracks().forEach((track) => track.stop());
      if (!active.current) return;
      setState("idle");
      setNotice(
        error instanceof DOMException && error.name === "NotAllowedError"
          ? "Microphone permission was denied. Change your browser permission or attach audio."
          : "The microphone could not start. Try attaching an audio file.",
      );
    }
  }
  return (
    <span>
      <button
        type="button"
        className="message-button"
        onClick={() => void toggle()}
        disabled={disabled || state === "requesting"}
      >
        {state === "recording"
          ? "Stop recording"
          : state === "requesting"
            ? "Waiting for microphone…"
            : "Record voice"}
      </button>
      {notice && <small role="status">{notice}</small>}
    </span>
  );
}
