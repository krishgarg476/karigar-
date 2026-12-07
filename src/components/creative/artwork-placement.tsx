"use client";

import { useEffect, useState } from "react";
import { placementModels, type PlacementModel } from "@/lib/artwork-ar";
import { translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";

type Capability = "ios" | "android" | "insecure" | "unsupported";

export function ArtworkPlacement({
  model,
  locale,
}: {
  model: PlacementModel;
  locale: Locale;
}) {
  const t = translate(locale);
  const [capability, setCapability] = useState<Capability>();
  const [open, setOpen] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const path = `/assets/models/ar/${model}`;
  const size = placementModels[model];
  useEffect(() => {
    function detect() {
      if (window.location.protocol !== "https:") return "insecure";
      if (document.createElement("a").relList.supports("ar")) return "ios";
      if (
        /Android/i.test(navigator.userAgent) &&
        /Chrome\//.test(navigator.userAgent)
      )
        return "android";
      return "unsupported";
    }
    const frame = requestAnimationFrame(() => {
      setCapability(detect());
      if (
        new URLSearchParams(window.location.search).has("placement-unavailable")
      ) {
        setUnavailable(true);
        setOpen(true);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const fallback =
    capability === "insecure"
      ? t(
          "Camera placement needs an HTTPS preview on your phone.",
          "फ़ोन पर कैमरे से रखने के लिए HTTPS पूर्वावलोकन चाहिए।",
        )
      : t(
          "Camera placement is unavailable here. Use the artwork images and dimensions on this page.",
          "यहाँ कैमरे से रखना उपलब्ध नहीं है। इस पृष्ठ पर चित्र और माप देखें।",
        );
  function androidLink() {
    const returnURL = new URL(window.location.href);
    returnURL.searchParams.set("placement-unavailable", "1");
    const query = new URLSearchParams({
      file: new URL(path + ".glb", location.origin).href,
      mode: "ar_only",
      resizable: "false",
    });
    return `intent://arvr.google.com/scene-viewer/1.0?${query}#Intent;scheme=https;package=com.google.ar.core;action=android.intent.action.VIEW;S.browser_fallback_url=${encodeURIComponent(returnURL.href)};end;`;
  }
  return (
    <details
      className="artwork-placement"
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="editorial-link">
        {t("View in your space", "अपनी जगह में देखें")}
      </summary>
      {open && (
        <div className="artwork-placement-body">
          <p>
            {t("Illustrative model", "उदाहरणात्मक मॉडल")} · {size.diameter} ×{" "}
            {size.height} {t("cm", "सेमी")}
          </p>
          {capability === "ios" ? (
            <>
              <p>
                {t(
                  "Open the camera preview and follow the device instructions to find a surface.",
                  "कैमरा दृश्य खोलें और सतह खोजने के लिए फ़ोन के निर्देश देखें।",
                )}
              </p>
              <a
                className="button-link"
                rel="ar"
                href={path + ".usdz#allowsContentScaling=0"}
                aria-label={t("Open in AR Quick Look", "AR Quick Look में खोलें")}
              >
                {/* Quick Look requires an image as the link's first child. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/motifs/placement.svg"
                  width="20"
                  height="20"
                  alt={t("Open in AR Quick Look", "AR Quick Look में खोलें")}
                />
              </a>
            </>
          ) : capability === "android" && !unavailable ? (
            <>
              <p>
                {t(
                  "Open the camera preview and follow the device instructions to find a surface.",
                  "कैमरा दृश्य खोलें और सतह खोजने के लिए फ़ोन के निर्देश देखें।",
                )}
              </p>
              <a className="button-link" href={androidLink()}>
                {t("Open in Scene Viewer", "Scene Viewer में खोलें")}
              </a>
            </>
          ) : (
            <p role="status">{fallback}</p>
          )}
        </div>
      )}
    </details>
  );
}
