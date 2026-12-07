"use client";

import { useState } from "react";

export function AudioPlayer({ src }: { src: string }) {
  const [duration, setDuration] = useState("");
  function updateDuration(audio: HTMLAudioElement) {
    const seconds = Math.floor(audio.duration);
    if (Number.isFinite(seconds))
      setDuration(
        Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0"),
      );
  }
  return (
    <div className="message-audio">
      <audio
        controls
        preload="metadata"
        src={src}
        onLoadedMetadata={(event) => updateDuration(event.currentTarget)}
        onDurationChange={(event) => updateDuration(event.currentTarget)}
        aria-label="Voice message playback"
      />
      {duration && <small>Duration {duration}</small>}
    </div>
  );
}
