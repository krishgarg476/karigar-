"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";
import { AudioGuide } from "./audio-guide";

const Scene = dynamic(() => import("./scenes/workshop-scene"), { ssr: false });

class WorkshopBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.error ? null : this.props.children;
  }
}

const stops = [
  {
    label: ["Doorway", "दरवाज़ा"],
    note: [
      "Daylight crosses the clay room from a recessed window. Start with the wheel to the left, then follow the finished shapes toward the back table.",
      "गहरी खिड़की से रोशनी मिट्टी की कार्यशाला में आती है। पहले बाईं ओर चाक देखें, फिर पीछे की मेज़ पर रखे आकार देखें।",
    ],
    href: "#wheel",
  },
  {
    label: ["Potter’s wheel", "कुम्हार का चाक"],
    note: [
      "The wheel holds a shallow study. Its broad foot keeps the bowl steady while the wall opens outward toward the rim.",
      "चाक पर उथला कटोरा है। चौड़ा तल कटोरे को संभालता है और दीवार किनारे की ओर खुलती है।",
    ],
    href: "/explore/clay-and-light",
  },
  {
    label: ["Drying table", "सुखाने की मेज़"],
    note: [
      "The forms on this table show different wall heights and shoulders. Drying and finishing are separate stages, even when the silhouette already looks complete.",
      "मेज़ पर रखे पात्रों की ऊँचाई और कंधे अलग हैं। आकार पूरा दिखने पर भी सुखाना और सतह सँवारना अलग चरण हैं।",
    ],
    href: "/shop?craft=ceramics",
  },
  {
    label: ["Tools and ribs", "औज़ार और पट्टियाँ"],
    note: [
      "A wooden rib supports the clay wall while a narrow tool makes a deliberate line. Look for differences between a shaped edge and an incised mark.",
      "लकड़ी की पट्टी मिट्टी की दीवार को सहारा देती है। पतला औज़ार रेखा बनाता है। आकार दिए किनारे और खींची रेखा का अंतर देखें।",
    ],
    href: "/makers/courtyard-clay",
  },
] as const;

export function ImmersiveWorkshop({ locale }: { locale: Locale }) {
  const t = translate(locale);
  const i = locale === "hi" ? 1 : 0;
  const [active, setActive] = useState(false);
  const [visible, setVisible] = useState(true);
  const [failed, setFailed] = useState(false);
  const [stop, setStop] = useState(0);
  const [angle, setAngle] = useState(0);
  const [pitch, setPitch] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const entry = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!active || !stage.current) return;
    const observer = new IntersectionObserver(([event]) =>
      setVisible(event.isIntersecting),
    );
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, [active]);
  function fail() {
    setFailed(true);
    setActive(false);
  }
  function exit() {
    setActive(false);
    entry.current?.focus();
  }
  function lift(amount: number) {
    setPitch((value) => Math.max(-0.8, Math.min(0.72, value + amount)));
  }
  return (
    <section className="immersive-workshop" aria-labelledby="immersive-title">
      <div className="immersive-workshop-heading">
        <div>
          <p className="editorial-kicker">
            {t("Spatial study", "स्थान का अध्ययन")}
          </p>
          <h2 id="immersive-title">
            {t("A room for clay", "मिट्टी की एक कार्यशाला")}
          </h2>
        </div>
        <button
          ref={entry}
          type="button"
          className="button-link"
          aria-expanded={active}
          onClick={() => {
            if (active) {
              exit();
              return;
            }
            const context = document
              .createElement("canvas")
              .getContext("webgl2");
            if (!context) {
              fail();
              return;
            }
            context.getExtension("WEBGL_lose_context")?.loseContext();
            setVisible(true);
            setFailed(false);
            setActive(true);
          }}
        >
          {active
            ? t("Exit the room", "कार्यशाला से बाहर जाएँ")
            : t("Enter the pottery workshop", "मिट्टी की कार्यशाला में जाएँ")}
        </button>
      </div>
      <p>
        {t(
          "An original reconstruction with four viewpoints. The illustrated studies below cover the same materials and making stages.",
          "चार दृष्टिकोणों वाला एक रचा गया कक्ष। नीचे सचित्र अध्ययनों में यही सामग्री और चरण देखें।",
        )}
      </p>
      {failed && (
        <p role="status">
          {t(
            "The spatial view is unavailable. Continue with the illustrated workshop below.",
            "स्थान का दृश्य उपलब्ध नहीं है। नीचे सचित्र कार्यशाला देखें।",
          )}
        </p>
      )}
      {active && (
        <>
          <div
            className="workshop-spatial-stage"
            ref={stage}
            onPointerDown={(event) => {
              if (event.button !== 0) return;
              drag.current = { x: event.clientX, y: event.clientY };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onLostPointerCapture={() => {
              drag.current = null;
            }}
            onPointerMove={(event) => {
              if (!drag.current) return;
              const x = event.clientX - drag.current.x,
                y = event.clientY - drag.current.y;
              drag.current = { x: event.clientX, y: event.clientY };
              setAngle((value) => (value + x * 0.006) % (Math.PI * 2));
              lift(y * 0.006);
            }}
          >
            {visible && (
              <WorkshopBoundary onError={fail}>
                <Scene stop={stop} angle={angle} pitch={pitch} onLoss={fail} />
              </WorkshopBoundary>
            )}
          </div>
          <div
            className="scene-toolbar"
            role="group"
            aria-label={t("Look around the workshop", "कार्यशाला के चारों ओर देखें")}
          >
            <button
              type="button"
              className="editorial-link"
              onClick={() => setAngle((v) => v + Math.PI / 8)}
            >
              {t("Look left", "बाएँ देखें")}
            </button>
            <button
              type="button"
              className="editorial-link"
              onClick={() => setAngle((v) => v - Math.PI / 8)}
            >
              {t("Look right", "दाएँ देखें")}
            </button>
            <button
              type="button"
              className="editorial-link"
              onClick={() => lift(0.18)}
            >
              {t("Look up", "ऊपर देखें")}
            </button>
            <button
              type="button"
              className="editorial-link"
              onClick={() => lift(-0.18)}
            >
              {t("Look down", "नीचे देखें")}
            </button>
          </div>
          <div
            className="workshop-viewpoints"
            role="group"
            aria-label={t("Workshop viewpoints", "कार्यशाला के दृष्टिकोण")}
          >
            {stops.map(({ label }, index) => (
              <button
                key={label[0]}
                type="button"
                className="editorial-link"
                aria-pressed={stop === index}
                onClick={() => {
                  setStop(index);
                  setAngle(0);
                  setPitch(0);
                }}
              >
                {label[i]}
              </button>
            ))}
          </div>
          <div className="workshop-stop-details" key={stop}>
            <h3>{stops[stop].label[i]}</h3>
            <p>{stops[stop].note[i]}</p>
            <a href={stops[stop].href} className="editorial-link">
              {t("Follow this study", "इस अध्ययन को आगे देखें")}
            </a>
            <AudioGuide
              text={stops[stop].note[i]}
              language={locale}
              hindi={i === 1}
            />
          </div>
        </>
      )}
    </section>
  );
}
