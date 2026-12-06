"use client";

import { useEffect, useRef, useState } from "react";

export function FilterSubmit({
  label,
  pending,
}: {
  label: string;
  pending: string;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const form = button.current?.form;
    const submit = () => setBusy(true);
    const reset = () => setBusy(false);
    form?.addEventListener("submit", submit);
    window.addEventListener("pageshow", reset);
    return () => {
      form?.removeEventListener("submit", submit);
      window.removeEventListener("pageshow", reset);
    };
  }, []);
  return (
    <button ref={button} className="button-link" type="submit" aria-busy={busy}>
      {busy ? pending : label}
    </button>
  );
}
