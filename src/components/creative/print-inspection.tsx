"use client";

import { useRef, useState, type ReactNode } from "react";
import { translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";

function SizeReference({
  dimensions,
  locale,
}: {
  dimensions: string;
  locale: Locale;
}) {
  const t = translate(locale);
  const read = dimensions.match(
    /(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)(?:\s*[×x]\s*(\d+(?:\.\d+)?))?\s*cm/i,
  );
  const values = read ? read.slice(1).filter(Boolean).map(Number) : [];
  if (!values.length)
    return <span className="scale-reference">{dimensions}</span>;
  const reference = 10;
  const longest = Math.max(reference, ...values);
  const scale = (value: number) => (160 * value) / longest;
  const rows = [...values, reference];
  return (
    <details className="size-reference">
      <summary>
        {t("Size reference", "माप का संदर्भ")} · {dimensions}
      </summary>
      <figure>
        <svg
          viewBox={`0 0 230 ${rows.length * 27 + 8}`}
          role="img"
          aria-label={t(
            "Listed measurements shown relative to a 10 centimetre reference",
            "10 सेंटीमीटर के संदर्भ में दिए गए माप",
          )}
        >
          {rows.map((measure, index) => {
            const y = 14 + index * 27;
            const end = 10 + scale(measure);
            return (
              <g key={index} data-size-reference={index === rows.length - 1}>
                <path d={`M10 ${y - 4}v8m0 -4h${scale(measure)}m0 -4v8`} />
                <text x={end + 7} y={y + 3}>
                  {measure} cm
                </text>
              </g>
            );
          })}
        </svg>
        <figcaption>
          {t(
            "The dashed line represents 10 cm. The drawing compares the listed dimensions.",
            "टूटी रेखा 10 सेमी दर्शाती है। चित्र दिए गए मापों की तुलना करता है।",
          )}
        </figcaption>
      </figure>
    </details>
  );
}

export function PrintInspection({
  children,
  detail,
  locale,
  title,
  dimensions,
}: {
  children: ReactNode;
  detail: ReactNode;
  locale: Locale;
  title: string;
  dimensions: string | null;
}) {
  const t = translate(locale);
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(100);
  const [inspect, setInspect] = useState(false);
  return (
    <>
      {children}
      <div className="inspection-actions">
        <button
          className="editorial-link"
          type="button"
          onClick={() => {
            setInspect(true);
            dialog.current?.showModal();
          }}
        >
          {t("Magnify illustration", "चित्र बड़ा करके देखें")}
        </button>
        {dimensions && (
          <SizeReference dimensions={dimensions} locale={locale} />
        )}
      </div>
      <dialog
        ref={dialog}
        className="artwork-inspection"
        aria-label={t("Magnified artwork illustration", "कृति का बड़ा चित्र")}
        onClose={() => {
          setZoom(100);
          setInspect(false);
        }}
      >
        <div className="inspection-toolbar">
          <h2>{title}</h2>
          <form method="dialog">
            <button className="button-link button-link-outline">
              {t("Close", "बंद करें")}
            </button>
          </form>
        </div>
        <label className="zoom-range">
          {t("Magnification", "बड़ा करके देखें")} · {zoom}%
          <input
            type="range"
            min="100"
            max="220"
            step="10"
            value={zoom}
            onChange={(event) => setZoom(event.target.valueAsNumber)}
          />
        </label>
        <div
          className="inspection-window"
          tabIndex={0}
          aria-label={t("Scrollable image area", "स्क्रॉल वाला चित्र क्षेत्र")}
        >
          {inspect && <div style={{ width: zoom + "%" }}>{detail}</div>}
        </div>
        <p className="creative-status">
          {t("AI illustration · DEMO", "एआई चित्र · डेमो")}
          {dimensions && " · " + dimensions}
        </p>
      </dialog>
    </>
  );
}
