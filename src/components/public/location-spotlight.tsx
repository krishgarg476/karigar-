"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import Link from "next/link";
import { translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";
import {
  nearbySpecialtyRegion,
  type SpecialtyMapRegion,
} from "@/lib/local-specialties";
import { SpecialtyMap } from "@/components/public/specialty-map";

const preferenceKey = "karigar_local_region_v1";
const preferenceEvent = "karigar-region-change";
let memoryRegion = "";

function readRegion() {
  try {
    return window.localStorage.getItem(preferenceKey) ?? "";
  } catch {
    return memoryRegion;
  }
}

function saveRegion(region: string) {
  memoryRegion = region;
  try {
    if (region) window.localStorage.setItem(preferenceKey, region);
    else window.localStorage.removeItem(preferenceKey);
  } catch {
    /* A blocked storage preference still works for this visit. */
  }
  window.dispatchEvent(new Event(preferenceEvent));
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(preferenceEvent, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(preferenceEvent, callback);
  };
}

export function LocationSpotlight({
  locale,
  regions,
  mapTileUrl,
}: {
  locale: Locale;
  regions: (SpecialtyMapRegion & { content: ReactNode })[];
  mapTileUrl?: string;
}) {
  const t = translate(locale);
  const preference = useSyncExternalStore(subscribe, readRegion, () => "");
  const selected = regions.find((region) => region.slug === preference);
  const [status, setStatus] = useState("");
  const [locating, setLocating] = useState(false);
  const request = useRef(0);
  useEffect(
    () => () => {
      request.current += 1;
    },
    [],
  );

  function chooseRegion(region: string) {
    request.current += 1;
    setLocating(false);
    setStatus("");
    saveRegion(region);
  }

  function locate() {
    if (!window.isSecureContext || !navigator.geolocation) {
      setStatus(
        t(
          "Location is unavailable in this browser. Choose a region below.",
          "इस ब्राउज़र में स्थान उपलब्ध नहीं है। नीचे क्षेत्र चुनें।",
        ),
      );
      return;
    }
    const currentRequest = ++request.current;
    setLocating(true);
    setStatus(t("Finding specialties near you…", "आपके आसपास के शिल्प खोज रहे हैं…"));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (request.current !== currentRequest) return;
        const region = nearbySpecialtyRegion(
          coords.latitude,
          coords.longitude,
          regions.map(({ slug }) => slug),
        );
        saveRegion(region ?? "");
        setLocating(false);
        setStatus(
          region
            ? t(
                "Showing a collection within 100 km of your location. You can change the region below.",
                "आपके स्थान से 100 किमी के भीतर का संग्रह दिखा रहे हैं। आप नीचे क्षेत्र बदल सकते हैं।",
              )
            : t(
                "We don’t have local specialties near you yet. Our preview covers Jaipur and Prayagraj; choose either region to explore.",
                "आपके पास के शिल्प अभी उपलब्ध नहीं हैं। इस पूर्वावलोकन में जयपुर और प्रयागराज हैं; देखने के लिए कोई क्षेत्र चुनें।",
              ),
        );
      },
      (error) => {
        if (request.current !== currentRequest) return;
        setLocating(false);
        setStatus(
          error.code === 1
            ? t(
                "Location permission was not granted. You can still choose a region.",
                "स्थान की अनुमति नहीं मिली। आप फिर भी क्षेत्र चुन सकते हैं।",
              )
            : error.code === 3
              ? t(
                  "Finding your location took too long. Try again or choose a region.",
                  "स्थान खोजने में अधिक समय लगा। फिर प्रयास करें या क्षेत्र चुनें।",
                )
              : t(
                  "We couldn’t find your location. Try again or choose a region.",
                  "आपका स्थान नहीं मिल सका। फिर प्रयास करें या क्षेत्र चुनें।",
                ),
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  return (
    <section
      id="local-specialties"
      className="local-specialties"
      aria-labelledby="local-specialties-title"
    >
      <div className="local-specialties-heading">
        <div className="atelier-heading">
          <p className="editorial-kicker">
            {t("From your corner of India", "भारत में आपके आसपास")}
          </p>
          <h2 id="local-specialties-title">
            {t("Local specialties, closer to you.", "आपके आसपास के खास शिल्प।")}
          </h2>
          <p>
            {t(
              "Discover regional craft and give local makers a place in your everyday life.",
              "क्षेत्रीय शिल्प खोजें और स्थानीय कारीगरों की कृतियों को अपने रोज़मर्रा में जगह दें।",
            )}
          </p>
        </div>
        <button
          type="button"
          className="button-link"
          onClick={locate}
          disabled={locating}
        >
          {locating
            ? t("Finding your location…", "आपका स्थान खोज रहे हैं…")
            : t("Use my location", "मेरा स्थान इस्तेमाल करें")}
        </button>
      </div>
      <div className="local-specialties-controls">
        <label htmlFor="local-specialties-region">
          {t("Or choose a region", "या क्षेत्र चुनें")}
        </label>
        <select
          id="local-specialties-region"
          value={selected?.slug ?? ""}
          onChange={(event) => chooseRegion(event.target.value)}
        >
          <option value="">{t("Choose a region", "क्षेत्र चुनें")}</option>
          {regions.map((region) => (
            <option key={region.slug} value={region.slug}>
              {region.name}
            </option>
          ))}
        </select>
        {selected && (
          <button type="button" onClick={() => chooseRegion("")}>
            {t("Clear region", "क्षेत्र हटाएँ")}
          </button>
        )}
      </div>
      <p className="local-specialties-privacy">
        {t(
          "Location is requested only when you choose. Only your region is remembered on this device; coordinates stay in your browser.",
          "आपके चुनने पर ही स्थान माँगा जाता है। इस डिवाइस पर केवल क्षेत्र याद रखा जाता है; निर्देशांक आपके ब्राउज़र में रहते हैं।",
        )}
      </p>
      <p role="status" className="local-specialties-status">
        {status}
      </p>
      <SpecialtyMap
        locale={locale}
        regions={regions}
        selected={selected?.slug ?? ""}
        onSelect={chooseRegion}
        tileUrl={mapTileUrl}
      />
      {selected ? (
        <div id="local-specialties-featured">{selected.content}</div>
      ) : (
        <div className="local-specialties-empty">
          <p>
            {t(
              "Choose a region to see its crafts, makers and featured pieces. The illustrative preview currently covers Jaipur and Prayagraj.",
              "शिल्प, कारीगर और खास कृतियाँ देखने के लिए क्षेत्र चुनें। इस उदाहरण में अभी जयपुर और प्रयागराज शामिल हैं।",
            )}
          </p>
          <Link className="editorial-link" href="/shop">
            {t("Browse all crafts", "सभी शिल्प देखें")} ↗
          </Link>
        </div>
      )}
      <noscript>
        <p>
          {t("Choose a collection: ", "संग्रह चुनें: ")}
          {regions.map((region) => (
            <Link
              key={region.slug}
              href={`/shop?region=${encodeURIComponent(region.slug)}`}
            >
              {region.name} ·{" "}
            </Link>
          ))}
        </p>
      </noscript>
    </section>
  );
}
