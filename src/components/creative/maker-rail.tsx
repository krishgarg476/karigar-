"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { translate } from "@/lib/discovery";

export function MakerRail({
  children,
  locale,
}: {
  children: ReactNode;
  locale: Locale;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const t = translate(locale);
  const populated = Children.count(children) > 2;
  const [edges, setEdges] = useState({ first: true, last: false });
  useEffect(() => {
    const panel = rail.current;
    if (!panel || !populated) return;
    const update = () =>
      setEdges({
        first: panel.scrollLeft <= 2,
        last: panel.scrollWidth - panel.clientWidth - panel.scrollLeft <= 2,
      });
    const size = new ResizeObserver(update);
    size.observe(panel);
    panel.addEventListener("scroll", update, { passive: true });
    return () => {
      panel.removeEventListener("scroll", update);
      size.disconnect();
    };
  }, [populated]);
  function move(direction: number) {
    const panel = rail.current;
    if (!panel) return;
    panel.scrollBy({
      left: panel.clientWidth * 0.68 * direction,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <div className="maker-rail">
      {populated && (
        <div
          className="maker-rail-controls"
          role="group"
          aria-label={t("Maker portraits", "कारीगरों के चित्र")}
        >
          <button
            type="button"
            onClick={() => move(-1)}
            disabled={edges.first}
            aria-label={t("Previous makers", "पिछले कारीगर")}
          >
            ←
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            disabled={edges.last}
            aria-label={t("Next makers", "अगले कारीगर")}
          >
            →
          </button>
        </div>
      )}
      <div className="home-makers" ref={rail}>
        {children}
      </div>
    </div>
  );
}
