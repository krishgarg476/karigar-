"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import {
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import type { SampledBackdrop } from "@/landing/lib/frames";
import {
  createEdgeStripCache,
  drawSeamlessFrame,
  sampleBackdropFromImage,
  type EdgeStripCache,
} from "@/landing/lib/canvasRenderer";
import {
  createFramePreloader,
  type FramePreloader,
} from "@/landing/lib/framePreloader";
import { HeroBrandOverlay } from "./HeroBrandOverlay";
import { useLandingTransition } from "./LandingTransition";

interface HeroExperienceProps {
  frames: string[];
  sampledBackdrop: SampledBackdrop;
}

export function HeroExperience({
  frames,
  sampledBackdrop,
}: HeroExperienceProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const decodedFramesRef = useRef<(HTMLImageElement | null)[]>([]);
  const targetFrameRef = useRef<number>(0);
  const lastDrawnFrameRef = useRef<number>(-1);
  const lastViewportRef = useRef<{
    width: number;
    height: number;
    dpr: number;
  }>({
    width: 0,
    height: 0,
    dpr: 1,
  });
  const rafIdRef = useRef<number | null>(null);
  const preloaderRef = useRef<FramePreloader | null>(null);
  const edgeCacheRef = useRef<EdgeStripCache | null>(null);
  const activeBackdropRef = useRef<SampledBackdrop>(sampledBackdrop);
  const hasSampledFirstFrameRef = useRef<boolean>(false);

  const [canvasFailed, setCanvasFailed] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const { navigateToApp } = useLandingTransition();

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const findBestReadyFrame = useCallback((desiredIdx: number): number => {
    const store = decodedFramesRef.current;
    const total = store.length;
    if (total === 0) return -1;
    if (store[desiredIdx]) return desiredIdx;

    for (let delta = 1; delta < total; delta++) {
      const prev = desiredIdx - delta;
      if (prev >= 0 && store[prev]) return prev;
      const next = desiredIdx + delta;
      if (next < total && store[next]) return next;
    }

    return -1;
  }, []);

  const renderFrame = useCallback(() => {
    rafIdRef.current = null;

    const canvas = canvasRef.current;
    const stickyEl = stickyRef.current;
    if (!canvas || !stickyEl) return;

    const rect = stickyEl.getBoundingClientRect();
    const cssWidth = rect.width;
    const cssHeight = rect.height;
    if (cssWidth <= 0 || cssHeight <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetPixelW = Math.round(cssWidth * dpr);
    const targetPixelH = Math.round(cssHeight * dpr);

    const prev = lastViewportRef.current;
    const sizeChanged =
      prev.width !== targetPixelW ||
      prev.height !== targetPixelH ||
      prev.dpr !== dpr;

    if (sizeChanged) {
      canvas.width = targetPixelW;
      canvas.height = targetPixelH;
      lastViewportRef.current = {
        width: targetPixelW,
        height: targetPixelH,
        dpr,
      };
    }

    const desiredIdx = targetFrameRef.current;
    const readyIdx = findBestReadyFrame(desiredIdx);
    if (readyIdx === -1) return;

    if (!sizeChanged && readyIdx === lastDrawnFrameRef.current) {
      return;
    }

    const img = decodedFramesRef.current[readyIdx];
    if (!img) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) {
      setCanvasFailed(true);
      return;
    }

    try {
      if (!edgeCacheRef.current) {
        edgeCacheRef.current = createEdgeStripCache();
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawSeamlessFrame(
        ctx,
        img,
        cssWidth,
        cssHeight,
        activeBackdropRef.current,
        edgeCacheRef.current,
      );

      lastDrawnFrameRef.current = readyIdx;
    } catch {
      setCanvasFailed(true);
    }
  }, [findBestReadyFrame]);

  const scheduleRender = useCallback(() => {
    if (rafIdRef.current !== null) return;
    rafIdRef.current = window.requestAnimationFrame(renderFrame);
  }, [renderFrame]);

  const progressToFrameIndex = useCallback(
    (progress: number): number => {
      if (frames.length <= 1 || shouldReduceMotion) return 0;
      const clamped = Math.min(1, Math.max(0, progress));
      return Math.min(
        frames.length - 1,
        Math.round(clamped * (frames.length - 1)),
      );
    },
    [frames.length, shouldReduceMotion],
  );

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    if (shouldReduceMotion) return;
    const nextIdx = progressToFrameIndex(latest);
    if (nextIdx !== targetFrameRef.current) {
      targetFrameRef.current = nextIdx;
      preloaderRef.current?.boostAround(nextIdx);
      scheduleRender();
    }
  });

  useEffect(() => {
    decodedFramesRef.current = new Array(frames.length).fill(null);
    lastDrawnFrameRef.current = -1;
    hasSampledFirstFrameRef.current = false;

    if (frames.length === 0) {
      return;
    }

    const initialIdx = progressToFrameIndex(scrollYProgress.get());
    targetFrameRef.current = initialIdx;

    const preloader = createFramePreloader(
      frames,
      (loadedIdx, img) => {
        decodedFramesRef.current[loadedIdx] = img;

        if (loadedIdx === 0 && !hasSampledFirstFrameRef.current) {
          hasSampledFirstFrameRef.current = true;
          try {
            if (!edgeCacheRef.current) {
              edgeCacheRef.current = createEdgeStripCache();
            }
            activeBackdropRef.current = sampleBackdropFromImage(
              img,
              edgeCacheRef.current,
              sampledBackdrop,
            );
          } catch {
            // Retain default sampled studio backdrop if canvas read fails.
          }
        }

        const desired = targetFrameRef.current;
        const currentDrawn = lastDrawnFrameRef.current;

        const shouldRedraw =
          currentDrawn === -1 ||
          loadedIdx === desired ||
          Math.abs(loadedIdx - desired) < Math.abs(currentDrawn - desired);

        if (shouldRedraw) {
          scheduleRender();
        }
      },
      { firstFrameOnly: Boolean(shouldReduceMotion) },
    );

    preloaderRef.current = preloader;
    if (initialIdx > 0 && !shouldReduceMotion) {
      preloader.boostAround(initialIdx);
    }

    const stickyEl = stickyRef.current;
    const resizeObserver =
      stickyEl && typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            scheduleRender();
          })
        : null;

    if (stickyEl && resizeObserver) {
      resizeObserver.observe(stickyEl);
    }

    const handleResize = () => scheduleRender();
    window.addEventListener("resize", handleResize, { passive: true });

    return () => {
      preloader.destroy();
      preloaderRef.current = null;
      resizeObserver?.disconnect();
      window.removeEventListener("resize", handleResize);
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      decodedFramesRef.current = [];
    };
  }, [
    frames,
    progressToFrameIndex,
    sampledBackdrop,
    scheduleRender,
    scrollYProgress,
    shouldReduceMotion,
  ]);

  const handleSkipIntro = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    navigateToApp("/");
  };

  const heroSectionClass = shouldReduceMotion
    ? "relative h-screen w-full supports-[height:100dvh]:h-[100dvh]"
    : "relative h-[380vh] w-full";

  return (
    <section
      id="hero-story"
      ref={containerRef}
      aria-label="Karigar craftsmanship story"
      className={heroSectionClass}
      style={{
        backgroundColor: sampledBackdrop.base,
        backgroundImage: `linear-gradient(135deg, ${sampledBackdrop.topLeft} 0%, ${sampledBackdrop.base} 52%, ${sampledBackdrop.bottomRight} 100%)`,
      }}
    >
      <div
        ref={stickyRef}
        className="sticky top-0 h-screen w-full overflow-hidden supports-[height:100dvh]:h-[100dvh]"
      >
        {frames.length > 0 && !canvasFailed ? (
          <canvas
            ref={canvasRef}
            aria-label="Silver needle weaving crimson threads into embroidered Indian textile"
            className="block h-full w-full"
          />
        ) : (
          frames[0] && (
            <Image
              src={frames[0]}
              alt="Silver needle weaving crimson threads into embroidered Indian textile"
              fill
              unoptimized
              priority
              className="object-cover object-center"
            />
          )
        )}

        <HeroBrandOverlay scrollYProgress={scrollYProgress} />

        {/* Immediate bypass control so visitors never wait for scroll animation */}
        <div className="pointer-events-none absolute inset-x-0 bottom-5 z-30 mx-auto flex max-w-[90rem] items-center justify-between px-4 sm:bottom-7 sm:px-8 lg:px-14">
          <span className="hidden border border-[#c9baa4]/80 bg-[#f5f0e6]/88 px-3 py-1.5 text-[0.75rem] font-semibold tracking-[0.06em] text-[#575346] uppercase sm:inline-block">
            {shouldReduceMotion ? "Opening still" : "Scroll to weave the story"}
          </span>

          <Link
            href="/"
            onClick={handleSkipIntro}
            className="pointer-events-auto ml-auto inline-flex min-h-[42px] items-center gap-1.5 border border-[#c9baa4] bg-[#f5f0e6]/94 px-4 py-2 text-[0.8125rem] font-bold text-[#272820] underline-offset-4 transition-colors hover:border-[#263e53] hover:bg-[#faf7f1] hover:text-[#263e53]"
          >
            Skip Intro →
          </Link>
        </div>
      </div>
    </section>
  );
}
