"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function CommissionSync({
  id,
  latest,
  event,
}: {
  id: string;
  latest?: string;
  event?: string;
}) {
  const router = useRouter();
  useEffect(() => {
    const url = "/api/commission-thread/" + id;
    const controller = new AbortController();
    let refreshSent = false;
    async function synchronize() {
      if (document.hidden || controller.signal.aborted) return;
      try {
        const response = await fetch(url, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) return;
        const cursor = await response.json();
        if (
          !refreshSent &&
          (cursor.latest !== (latest ?? null) ||
            cursor.event !== (event ?? null)) &&
          !document.activeElement?.closest("form,dialog")
        ) {
          refreshSent = true;
          router.refresh();
        }
      } catch {
        /* A later poll can retry a temporarily unavailable connection. */
      }
    }
    if (latest && !document.hidden)
      void fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seen: latest }),
        signal: controller.signal,
      }).catch(() => {});
    const timer = setInterval(() => void synchronize(), 5000);
    return () => {
      controller.abort();
      clearInterval(timer);
    };
  }, [id, latest, event, router]);
  return null;
}
