"use client";

import { useState } from "react";

export function StoryShare({
  path,
  labels,
}: {
  path: string;
  labels: {
    title: string;
    field: string;
    copy: string;
    copied: string;
    manual: string;
  };
}) {
  const [feedback, setFeedback] = useState("");
  const [url, setUrl] = useState(path);
  function open() {
    setUrl(new URL(path, window.location.origin).href);
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(
        new URL(path, window.location.origin).href,
      );
      setFeedback(labels.copied);
    } catch {
      setFeedback(labels.manual);
    }
  }
  return (
    <details className="interaction-details" onToggle={open}>
      <summary>{labels.title}</summary>
      <label className="editorial-field">
        {labels.field}
        <input
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
        />
      </label>
      <button
        className="button-link button-link-outline"
        type="button"
        onClick={copy}
      >
        {labels.copy}
      </button>
      <p role="status">{feedback}</p>
    </details>
  );
}
