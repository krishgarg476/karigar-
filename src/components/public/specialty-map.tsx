"use client";

import { useEffect, useRef, useState } from "react";
import type { Circle, Map as LeafletMap, Marker } from "leaflet";
import { translate } from "@/lib/discovery";
import type { Locale } from "@/lib/i18n";
import {
  specialtyPlaces,
  specialtyRadiusKm,
  type SpecialtyMapRegion,
} from "@/lib/local-specialties";

type MapControls = { select: (slug: string) => void; showAll: () => void };

export function SpecialtyMap({
  locale,
  regions,
  selected,
  onSelect,
  tileUrl = "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
}: {
  locale: Locale;
  regions: SpecialtyMapRegion[];
  selected: string;
  onSelect: (slug: string) => void;
  tileUrl?: string;
}) {
  const t = translate(locale);
  const container = useRef<HTMLDivElement>(null);
  const controls = useRef<MapControls | null>(null);
  const selectCallback = useRef(onSelect);
  const selection = useRef(selected);
  const [state, setState] = useState<"loading" | "ready" | "unavailable">(
    "loading",
  );
  const [tileError, setTileError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const active = regions.find((region) => region.slug === selected);

  useEffect(() => {
    selectCallback.current = onSelect;
  }, [onSelect]);
  useEffect(() => {
    selection.current = selected;
    controls.current?.select(selected);
  }, [selected]);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let disposed = false;
    let map: LeafletMap | undefined;
    let resize: ResizeObserver | undefined;
    const t = translate(locale);

    // Import in the browser: Leaflet needs window and should not enter SSR.
    void import("leaflet")
      .then((L) => {
        if (disposed) return;
        const view = L.map(element, {
          zoomControl: false,
          scrollWheelZoom: false,
          minZoom: 3,
          maxZoom: 18,
          zoomAnimation: false,
          fadeAnimation: false,
          markerZoomAnimation: false,
        });
        map = view;
        view.setView([26, 79], 5, { animate: false });
        L.control
          .zoom({
            zoomInTitle: t("Zoom in", "ज़ूम इन"),
            zoomOutTitle: t("Zoom out", "ज़ूम आउट"),
          })
          .addTo(view);

        const tiles = L.tileLayer(tileUrl, {
          maxZoom: 19,
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          // Request just the visible view; no prefetch or offline tile downloads.
          keepBuffer: 0,
        });
        tiles.on("tileerror", () => {
          if (!disposed) setTileError(true);
        });

        const points: { slug: string; marker: Marker; area: Circle }[] = [];
        const bounds = L.latLngBounds([]);
        for (const region of regions) {
          const place = specialtyPlaces.find(
            ({ slug }) => slug === region.slug,
          );
          if (!place) continue;
          const centre: [number, number] = [place.latitude, place.longitude];
          const area = L.circle(centre, {
            radius: specialtyRadiusKm * 1000,
            color: "#813a27",
            weight: 1.5,
            fillColor: "#a65339",
            fillOpacity: 0.08,
            dashArray: "5 6",
          }).addTo(view);
          bounds.extend(area.getBounds());
          const pin = document.createElement("span");
          pin.className = "local-map-pin-dot";
          pin.textContent = String(points.length + 1);
          const marker = L.marker(centre, {
            keyboard: true,
            title:
              t("Explore ", "शिल्प देखें: ") + region.name + t(" specialties", ""),
            icon: L.divIcon({
              className: "local-map-pin",
              html: pin,
              iconSize: [40, 40],
              iconAnchor: [20, 20],
            }),
          }).addTo(view);
          const button = marker.getElement();
          button?.setAttribute(
            "aria-label",
            t("Explore ", "शिल्प देखें: ") + region.name + t(" specialties", ""),
          );
          button?.setAttribute("aria-pressed", "false");
          button?.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            event.stopPropagation();
            selectCallback.current(region.slug);
          });
          const label = document.createElement("div");
          const name = document.createElement("strong");
          name.textContent = region.name;
          const crafts = document.createElement("span");
          crafts.textContent =
            region.craftNames.join(" · ") ||
            t("Collection coming soon", "संग्रह जल्द आ रहा है");
          label.append(name, crafts);
          marker.bindTooltip(label, {
            permanent: true,
            direction: "top",
            offset: [0, -22],
            className: "local-map-label",
            opacity: 1,
          });
          marker.on("click", () => selectCallback.current(region.slug));
          area.on("click", () => selectCallback.current(region.slug));
          points.push({ slug: region.slug, marker, area });
        }

        const showAll = () => {
          if (bounds.isValid())
            view.fitBounds(bounds, {
              padding: [38, 56],
              maxZoom: 6,
              animate: false,
            });
          else view.setView([23, 80], 4, { animate: false });
        };
        const select = (slug: string) => {
          for (const point of points) {
            const isActive = point.slug === slug;
            const icon = point.marker.getElement();
            icon?.setAttribute("aria-pressed", String(isActive));
            point.area.setStyle({
              weight: isActive ? 2.5 : 1.5,
              fillOpacity: isActive ? 0.18 : 0.08,
              dashArray: isActive ? undefined : "5 6",
            });
          }
          const point = points.find((point) => point.slug === slug);
          if (point)
            view.setView(point.marker.getLatLng(), 7, { animate: false });
          else showAll();
        };
        // View attributes expose actual camera changes for regression checks.
        const recordView = () => {
          element.dataset.zoom = String(view.getZoom());
          element.dataset.centre = `${view.getCenter().lat.toFixed(4)},${view.getCenter().lng.toFixed(4)}`;
        };
        view.on("moveend", recordView);
        controls.current = { select, showAll };
        select(selection.current);
        tiles.addTo(view);
        recordView();
        resize = new ResizeObserver(() => {
          view.invalidateSize({ pan: false });
        });
        resize.observe(element);
        setState("ready");
      })
      .catch(() => {
        if (!disposed) {
          resize?.disconnect();
          controls.current = null;
          map?.remove();
          map = undefined;
          setState("unavailable");
        }
      });

    return () => {
      disposed = true;
      resize?.disconnect();
      controls.current = null;
      map?.remove();
    };
  }, [locale, regions, attempt, tileUrl]);

  function retry() {
    setState("loading");
    setTileError(false);
    setAttempt((value) => value + 1);
  }

  return (
    <div id="local-craft-map" className="local-map-explorer">
      <div className="local-map-toolbar">
        <div>
          <p className="editorial-kicker">
            {t("Explore the craft map", "शिल्प का नक्शा देखें")}
          </p>
          <p id="local-map-instructions">
            {t(
              "Drag to explore. Pinch or use + / − to zoom. Select a pin to discover local specialties. Keyboard: arrow keys to pan, + / − to zoom.",
              "खोजने के लिए नक्शा खिसकाएँ। ज़ूम के लिए पिंच या + / − का उपयोग करें। स्थानीय शिल्प के लिए पिन चुनें। कीबोर्ड: खिसकाने के लिए तीर, ज़ूम के लिए + / −।",
            )}
          </p>
        </div>
        <button
          type="button"
          className="local-map-reset"
          disabled={state !== "ready"}
          onClick={() => controls.current?.showAll()}
        >
          {t("Show all regions", "सभी क्षेत्र दिखाएँ")}
        </button>
      </div>
      <div className="local-map-layout">
        <div className="local-map-frame">
          <div
            ref={container}
            className="local-specialties-map"
            role="region"
            tabIndex={0}
            aria-label={t(
              "Interactive map of local specialties",
              "स्थानीय शिल्प का इंटरैक्टिव नक्शा",
            )}
            aria-describedby="local-map-instructions"
            data-ready={state === "ready"}
          />
          {state === "loading" && (
            <p className="local-map-loading">
              {t("Opening the craft map…", "शिल्प का नक्शा खोल रहे हैं…")}
            </p>
          )}
        </div>
        <aside
          className="local-map-selection"
          aria-label={t("Map selection", "नक्शे पर चयन")}
          aria-live="polite"
        >
          <p className="editorial-kicker">
            {active
              ? t("Your regional discovery", "आपके चुने क्षेत्र का शिल्प")
              : t("Follow a pin, find a craft", "पिन चुनें, शिल्प खोजें")}
          </p>
          <h3>{active?.name ?? t("A place to begin.", "शुरुआत की एक जगह।")}</h3>
          {active ? (
            <>
              <p className="local-map-craft-summary">
                {active.craftNames.join(" · ") ||
                  t("New collection coming soon", "नया संग्रह जल्द आ रहा है")}
              </p>
              <p className="local-map-counts">
                {new Intl.NumberFormat(locale).format(active.makerCount)}{" "}
                {t(active.makerCount === 1 ? "maker" : "makers", "कारीगर")} ·{" "}
                {new Intl.NumberFormat(locale).format(active.listingCount)}{" "}
                {t(active.listingCount === 1 ? "piece" : "pieces", "कृतियाँ")}
              </p>
              <a className="editorial-link" href="#local-specialties-featured">
                {t("See featured pieces", "खास कृतियाँ देखें")} ↓
              </a>
            </>
          ) : (
            <p>
              {t(
                "Select Jaipur or Prayagraj on the map to see the crafts, makers and pieces in its collection.",
                "संग्रह के शिल्प, कारीगर और कृतियाँ देखने के लिए नक्शे पर जयपुर या प्रयागराज चुनें।",
              )}
            </p>
          )}
          <div className="local-map-legend">
            <span aria-hidden="true" />
            {t("100 km discovery area", "100 किमी का शिल्प खोज क्षेत्र")}
          </div>
          <p className="local-map-note">
            {t(
              "Pins mark city centres. Collections and makers are illustrative.",
              "पिन शहर के केंद्र दिखाते हैं। संग्रह और कारीगर उदाहरण हैं।",
            )}
          </p>
        </aside>
      </div>
      <div className="local-map-message" aria-live="polite">
        {(tileError || state === "unavailable") && (
          <p>
            {state === "unavailable"
              ? t(
                  "The map couldn’t open. You can still choose a region above.",
                  "नक्शा नहीं खुल सका। आप ऊपर क्षेत्र चुन सकते हैं।",
                )
              : t(
                  "Some map tiles couldn’t load. You can still select a pin or choose a region above.",
                  "नक्शे के कुछ हिस्से नहीं खुल सके। आप फिर भी पिन या ऊपर क्षेत्र चुन सकते हैं।",
                )}{" "}
            <button type="button" onClick={retry}>
              {t("Retry map", "नक्शा फिर खोलें")}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
