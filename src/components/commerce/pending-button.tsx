"use client";

import { useFormStatus } from "react-dom";
import type { Locale } from "@/lib/i18n";

export function PendingButton({
  text,
  locale,
  secondary = false,
}: {
  text: string;
  locale: Locale;
  secondary?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      className={"button-link" + (secondary ? " button-link-outline" : "")}
      disabled={pending}
      type="submit"
    >
      {pending ? (locale === "hi" ? "सहेज रहे हैं…" : "Saving…") : text}
    </button>
  );
}
