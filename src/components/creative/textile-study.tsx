"use client";

import { useId, useState } from "react";
import type { Locale } from "@/lib/i18n";

const palettes = [
  {
    name: ["Indigo and cotton", "नील और सूत"],
    ground: "#e2d2af",
    thread: "#253d58",
  },
  {
    name: ["Clay and linen", "मिट्टी और लिनन"],
    ground: "#e6d7ba",
    thread: "#8c4c38",
  },
  {
    name: ["Charcoal and sand", "कोयला और रेत"],
    ground: "#dec698",
    thread: "#34342c",
  },
] as const;

export function TextileStudy({ locale }: { locale: Locale }) {
  const hi = locale === "hi";
  const [palette, setPalette] = useState(0);
  const [repeat, setRepeat] = useState("plain");
  const [spacing, setSpacing] = useState(12);
  const [reverse, setReverse] = useState(false);
  const id = useId();
  const { ground, thread } = palettes[palette];
  const ink = reverse ? ground : thread;
  const paper = reverse ? thread : ground;
  const size = spacing * 4;
  return (
    <div className="textile-study">
      <figure>
        <svg viewBox="0 0 500 350" role="img" aria-labelledby={id + "-title"}>
          <title id={id + "-title"}>
            {(hi ? "चुना गया कपड़ा " : "Selected textile study ") +
              palettes[palette].name[hi ? 1 : 0] +
              " · " +
              repeat}
          </title>
          <defs>
            <pattern
              id={id + "-weave"}
              width="5"
              height="5"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0 1h5M1 0v5"
                fill="none"
                stroke="#2d2520"
                strokeOpacity=".19"
                strokeWidth=".7"
              />
            </pattern>
            <pattern
              id={id + "-repeat"}
              width={size}
              height={size}
              patternUnits="userSpaceOnUse"
            >
              <rect width={size} height={size} fill={paper} />
              {repeat === "plain" ? (
                <path
                  d={`M0 0h${spacing}v${spacing}H0zM${spacing} ${spacing}h${spacing}v${spacing}H${spacing}zM${2 * spacing} 0h${spacing}v${spacing}h-${spacing}zM${3 * spacing} ${spacing}h${spacing}v${spacing}h-${spacing}zM0 ${2 * spacing}h${spacing}v${spacing}H0zM${spacing} ${3 * spacing}h${spacing}v${spacing}h-${spacing}zM${2 * spacing} ${2 * spacing}h${spacing}v${spacing}h-${spacing}zM${3 * spacing} ${3 * spacing}h${spacing}v${spacing}h-${spacing}z`}
                  fill={ink}
                />
              ) : repeat === "stripe" ? (
                <path
                  d={`M${spacing} 0h${spacing / 2}v${size}h-${spacing / 2}zM${spacing * 2} 0h${spacing}v${size}h-${spacing}z`}
                  fill={ink}
                />
              ) : (
                <path
                  d={`M0 ${spacing * 3}L${spacing * 3} 0H${size}L0 ${size}zM${size} ${spacing * 3}L${spacing * 3} ${size}H${size}z`}
                  fill={ink}
                />
              )}
            </pattern>
          </defs>
          <rect width="500" height="350" fill={`url(#${id}-repeat)`} />
          <rect width="500" height="350" fill={`url(#${id}-weave)`} />
        </svg>
        <figcaption>
          {hi
            ? "प्रक्रिया को समझने के लिए चित्रण।"
            : "A procedural illustration of repeat and spacing."}
        </figcaption>
      </figure>
      <div className="textile-controls">
        <label>
          {hi ? "रंग" : "Palette"}
          <select
            value={palette}
            onChange={(event) => setPalette(Number(event.target.value))}
          >
            {palettes.map(({ name }, i) => (
              <option key={name[0]} value={i}>
                {name[hi ? 1 : 0]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {hi ? "दोहराव" : "Repeat"}
          <select
            value={repeat}
            onChange={(event) => setRepeat(event.target.value)}
          >
            <option value="plain">
              {hi ? "सादी बुनाई" : "Plain interlace"}
            </option>
            <option value="stripe">{hi ? "धारियाँ" : "Warp stripe"}</option>
            <option value="diagonal">{hi ? "तिरछी रेखाएँ" : "Diagonal"}</option>
          </select>
        </label>
        <label>
          {hi ? "दोहराव की दूरी" : "Repeat spacing"}
          <input
            type="range"
            min={6}
            max={27}
            value={spacing}
            onChange={(event) => setSpacing(Number(event.target.value))}
          />
        </label>
        <label className="commerce-check">
          <input
            type="checkbox"
            checked={reverse}
            onChange={(event) => setReverse(event.target.checked)}
          />
          {hi ? "रंग उलटें" : "Reverse colours"}
        </label>
      </div>
    </div>
  );
}
