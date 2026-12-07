"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { markLandingSeen } from "@/landing/lib/firstVisit";

interface LandingTransitionContextValue {
  isTransitioning: boolean;
  navigateToApp: (destination: string) => void;
}

const LandingTransitionContext =
  createContext<LandingTransitionContextValue | null>(null);

export function useLandingTransition(): LandingTransitionContextValue {
  const ctx = useContext(LandingTransitionContext);
  if (!ctx) {
    throw new Error(
      "useLandingTransition must be used within LandingTransitionProvider",
    );
  }
  return ctx;
}

export function LandingTransitionProvider({
  children,
}: {
  children: ReactNode;
}) {
  const router = useRouter();
  const [isTransitioning, setIsTransitioning] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (typeof document !== "undefined") {
        document.body.style.overflow = "";
        document.documentElement.style.overflow = "";
      }
    };
  }, []);

  const navigateToApp = useCallback(
    (destination: string) => {
      markLandingSeen();

      if (typeof document !== "undefined") {
        document.body.style.overflow = "";
        document.documentElement.style.overflow = "";
      }

      const prefersReducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (prefersReducedMotion) {
        router.push(destination);
        return;
      }

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }

      setIsTransitioning(true);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        router.push(destination);
      }, 220);
    },
    [router],
  );

  return (
    <LandingTransitionContext.Provider
      value={{ isTransitioning, navigateToApp }}
    >
      {children}
      <div
        aria-hidden="true"
        data-active={isTransitioning ? "true" : "false"}
        className="karigar-landing-transition-curtain"
      />
    </LandingTransitionContext.Provider>
  );
}
