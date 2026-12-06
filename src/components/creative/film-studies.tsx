import type { Locale } from "@/lib/i18n";
import { AtelierFilm } from "./film";

const studies = [
  {
    clip: "video-02-loom",
    label: ["Across the warp", "ताने के आर-पार"],
    description: [
      "Indigo threads cross a taut warp as the weaver guides the shuttle.",
      "बुनकर की शटल के साथ नीले धागे तने ताने के आर-पार जाते हैं।",
    ],
  },
  {
    clip: "video-03-block-print",
    label: ["Lift the block", "छापा उठाएँ"],
    description: [
      "A carved block lifts away from cloth, leaving a blue field of small repeating shapes.",
      "नक्काशीदार छापा उठता है और कपड़े पर नीली आकृतियों की कतार रह जाती है।",
    ],
  },
  {
    clip: "video-04-painted-pottery",
    label: ["Cobalt on a curve", "गोलाई पर नीला रंग"],
    description: [
      "A fine brush carries a cobalt flower around the shoulder of a pale jar.",
      "बारीक कूची हल्के पात्र की गोलाई पर नीला फूल बनाती है।",
    ],
  },
] as const;
const surfaces = [
  {
    clip: "video-05-indigo-clean",
    label: ["Indigo spreading through cloth", "कपड़े पर फैलता नील"],
  },
  {
    clip: "video-05-fabric",
    label: ["Cloth folding through light", "रोशनी में लहराता कपड़ा"],
  },
] as const;

export function FilmStudies({ locale }: { locale: Locale }) {
  const i = locale === "hi" ? 1 : 0;
  return (
    <section className="film-studies" aria-labelledby="film-studies-title">
      <h3 id="film-studies-title">
        {["Three studies in making", "बनाने की विधि के तीन अध्ययन"][i]}
      </h3>
      <div className="film-grid">
        {studies.map(({ clip, label, description }) => (
          <figure key={clip}>
            <AtelierFilm clip={clip} locale={locale} title={label[i]} />
            <figcaption>
              <strong>{label[i]}</strong>
              <br />
              {description[i]}{" "}
              <small>{["AI film · DEMO", "एआई फ़िल्म · डेमो"][i]}</small>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export function MaterialFilms({ locale }: { locale: Locale }) {
  const i = locale === "hi" ? 1 : 0;
  return (
    <div className="material-films">
      {surfaces.map(({ clip, label }) => (
        <figure key={clip}>
          <AtelierFilm
            clip={clip}
            locale={locale}
            title={label[i]}
            ambient
            widescreenOnly
          />
          <figcaption>
            {label[i]}{" "}
            <small>{["AI material study", "एआई सामग्री अध्ययन"][i]}</small>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
