"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  clearAppReturnCookie,
  isLocalStorageWritable,
  readLandingSeenLocal,
  writeLandingSeenCookie,
} from "@/landing/lib/firstVisit";

export function FirstVisitGate() {
  const router = useRouter();

  useEffect(() => {
    if (readLandingSeenLocal()) {
      writeLandingSeenCookie(true);
      router.refresh();
      return;
    }

    router.replace("/landing");
  }, [router]);

  return (
    <div
      className="flex min-h-screen flex-col items-center justify-center bg-[#f5f0e6] px-6 text-center text-[#272820]"
      role="status"
      aria-live="polite"
    >
      <p
        style={{
          fontFamily: "var(--font-heading)",
          fontSize: "2.25rem",
          letterSpacing: "0.095em",
        }}
      >
        KARIGAR
      </p>
      <p className="mt-2 text-[0.9rem] text-[#575346]">
        Preparing your introduction…
      </p>
      <noscript>
        <div className="mt-5 flex flex-wrap justify-center gap-4">
          <Link
            href="/landing"
            className="inline-block border border-[#263e53] bg-[#263e53] px-5 py-2.5 text-[0.875rem] font-bold text-[#f5f0e6] no-underline"
          >
            View Karigar Story
          </Link>
          <Link
            href="/explore"
            className="inline-block border border-[#263e53] px-5 py-2.5 text-[0.875rem] font-bold text-[#263e53] no-underline"
          >
            Enter Karigar
          </Link>
        </div>
      </noscript>
    </div>
  );
}

export function ReturningVisitSync({
  hasAppReturn,
  isAuthenticated,
}: {
  hasAppReturn: boolean;
  isAuthenticated: boolean;
}) {
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated) {
      return;
    }
    if (hasAppReturn) {
      clearAppReturnCookie();
      return;
    }
    // If localStorage is writable and the user explicitly cleared `karigar_landing_seen_v1`,
    // reset the companion cookie and present the introductory experience again.
    if (isLocalStorageWritable() && !readLandingSeenLocal()) {
      writeLandingSeenCookie(false);
      router.replace("/landing");
    }
  }, [hasAppReturn, isAuthenticated, router]);

  return null;
}
