import type { Catalogue, Listing } from "../server/data/catalogue.ts";
import type { Locale } from "./i18n.ts";
import { inCollection, staffCollections } from "./collections.ts";

export type SearchParams = Record<string, string | string[] | undefined>;
export type QueryProps = { searchParams: Promise<SearchParams> };
export const local = (locale: Locale, en: string, hi: string) =>
  locale === "hi" ? hi : en;
export const translate = (locale: Locale) => (en: string, hi: string) =>
  local(locale, en, hi);

export const offerTypes = {
  store: {
    title: ["At a Karigar store", "कारीगर स्टोर में"],
    action: ["Buy now", "अभी खरीदें"],
    intent: "checkout",
  },
  artisan: {
    title: ["With the artisan", "कारीगर के पास"],
    action: ["Request to buy", "खरीदने का अनुरोध करें"],
    intent: "request",
  },
  made_for_you: {
    title: ["Made for you", "आपके लिए बनाया जाएगा"],
    action: ["Customize & order", "विकल्प चुनें और ऑर्डर करें"],
    intent: "configure",
  },
  commission: {
    title: ["Commission a piece", "नई कृति बनवाएँ"],
    action: ["Enquire about commission", "नई कृति के बारे में पूछें"],
    intent: "commission",
  },
} as const;

export const subjectLabels = {
  craft: ["Craft knowledge", "शिल्प की जानकारी"],
  maker: ["Maker stories", "कारीगरों की कहानियाँ"],
  process: ["Making process", "बनाने की विधि"],
  piece: ["Piece stories", "कृतियों की कहानियाँ"],
  community: ["Community discovery", "समुदाय की खोज"],
} as const;

export const formatLabels = {
  photo: ["Photo", "तस्वीर"],
  gallery: ["Gallery", "चित्र संग्रह"],
  short_video: ["Short video", "छोटा वीडियो"],
  long_video: ["Long video", "लंबा वीडियो"],
  article: ["Article", "लेख"],
  mixed: ["Text and images", "लेख और तस्वीरें"],
} as const;

export const originLabels = {
  community: ["Community story", "समुदाय की कहानी"],
  maker: ["Maker-submitted", "कारीगर की ओर से"],
  karigar: ["Karigar editorial", "कारीगर संपादकीय"],
} as const;

const terms: Record<string, string> = {
  Ceramics: "मिट्टी के बर्तन",
  Textiles: "वस्त्र",
  "Block printing": "ब्लॉक छपाई",
  Woodwork: "काष्ठ शिल्प",
  Metalwork: "धातु शिल्प",
  Wood: "लकड़ी",
  Brass: "पीतल",
  "Glazed ceramic": "ग्लेज़ वाली चीनी मिट्टी",
  Clay: "मिट्टी",
  Cotton: "कपास",
  Jaipur: "जयपुर",
  Prayagraj: "प्रयागराज",
  "Courtyard Clay": "आँगन की मिट्टी",
  "River Loom": "नदी का करघा",
  "Paper Window": "कागज़ की खिड़की",
  "Kiln Margin": "भट्ठी का किनारा",
  "Carved Grain": "उकेरी लकड़ी",
  "Ochre Repeat": "गेरुए छाप",
  "Hammer & Hollow": "हथौड़ा और आकार",
  "Round shoulder vessel": "गोल कंधे वाला पात्र",
  "Flower-cut vessel": "फूल उकेरा पात्र",
  "Blue flower jar": "नीले फूलों वाला पात्र",
  "Brass peacock": "पीतल का मोर",
  "Lattice wood box": "जालीदार लकड़ी का डिब्बा",
  "Hammered brass bowl": "पीतल का छापदार कटोरा",
  "Pierced clay lantern": "मिट्टी की जालीदार लालटेन",
  "Madder repeat cloth": "मजीठ रंग की छपाई वाला कपड़ा",
  "Blue-run glaze vessel": "नीली धारियों वाला पात्र",
  "Pierced shoulder study": "जालीदार गोल पात्र का अध्ययन",
  "Ceramic ring study": "मिट्टी के छल्ले का अध्ययन",
  "Blue-earth vase": "नीली ग्लेज़ वाला फूलदान",
  "Brass ripple tray": "लहरदार पीतल की तश्तरी",
  "Split arch bookends": "मेहराबदार लकड़ी के बुकएंड",
  "Marigold print panel": "गेंदे की छपाई वाला पैनल",
  "Warp stripe runner": "नीली तानी वाला रनर",
  "Where the shoulder begins": "जहाँ पात्र का कंधा शुरू होता है",
  "Reading a clay surface": "मिट्टी की सतह पढ़ना",
  "Where the blue stops": "जहाँ नीला रंग ठहरता है",
  "Drawing around a jar": "पात्र की गोलाई पर चित्र",
  "The space between impressions": "छापों के बीच की जगह",
  "A latch in a field of leaves": "पत्तियों के बीच एक कुंडी",
  "Keeping the hammer marks": "हथौड़े के निशान सँजोना",
  "Indigo at the edge": "किनारे पर नील",
  "Objects in a quiet room": "शांत कमरे में रखी कृतियाँ",
  "Clay and light": "मिट्टी और रोशनी",
  "Two lines of thread": "धागे की दो कतारें",
  "A window of cloth": "कपड़े की एक खिड़की",
  "Low clay bowl": "उथला मिट्टी का कटोरा",
  "Black rim dish": "काले किनारे की मिट्टी की थाली",
  "Pale lidded jar": "ढक्कन वाला हल्का मिट्टी का पात्र",
  "A line inside the rim": "किनारे के भीतर एक रेखा",
  "Where the finish stops": "जहाँ सतह का रंग रुकता है",
  "Terracotta with dark slip": "गहरी परत वाली पकाई हुई मिट्टी",
  "Terracotta with a chalk-toned finish": "खड़िया रंग की सतह वाली पकाई हुई मिट्टी",
  "A shallow clay dish traced by one dark line. The curve of the rim and the faint throwing lines remain visible in warm side light.":
    "एक गहरी रेखा वाली उथली मिट्टी की थाली। बगल से आती गर्म रोशनी में किनारे का घुमाव और चाक की हल्की रेखाएँ दिखती हैं।",
  "A low cylindrical jar with a flat lid. The pale surface stops short of the foot and leaves the terracotta knob exposed.":
    "समतल ढक्कन वाला कम ऊँचाई का बेलनाकार पात्र। तल से पहले हल्का रंग रुक जाता है और ढक्कन की मिट्टी की पकड़ दिखती रहती है।",
  "Border cloth": "बॉर्डर वाला कपड़ा",
  "Fluted planter": "धारीदार गमला",
  "Woven wall study": "दीवार के लिए बुनी कृति",
  "Clay forms and surface studies.": "मिट्टी के आकार और सतहों का अध्ययन।",
  "Studies in thread, cloth and pattern.": "धागे, कपड़े और पैटर्न का अध्ययन।",
  "An illustrative account of testing the profile of a clay vessel.":
    "मिट्टी के पात्र का आकार परखने की एक उदाहरण कहानी।",
  "A fictional workshop note on trying two orders of coloured thread.":
    "रंगीन धागों को दो क्रमों में आज़माने पर काल्पनिक कार्यशाला की टिप्पणी।",
  "An illustrative community account of a tabletop textile study.":
    "मेज़ पर सजे एक वस्त्र अध्ययन पर समुदाय की काल्पनिक टिप्पणी।",
  "Karigar demo editorial": "कारीगर डेमो संपादकीय",
  "River Loom demo workshop": "नदी का करघा डेमो कार्यशाला",
  "Fictional demo contributor": "काल्पनिक डेमो योगदानकर्ता",
  "Fictional workshop for the Jaipur ceramics scenario.":
    "जयपुर में मिट्टी के बर्तन बनाने की काल्पनिक कार्यशाला।",
  "Fictional workshop for the Prayagraj textile scenario.":
    "प्रयागराज में बुनाई की काल्पनिक कार्यशाला।",
  "Fictional story-only participant in the Prayagraj scenario.":
    "प्रयागराज का एक काल्पनिक प्रतिभागी, जिसकी यहाँ सिर्फ़ कहानी है।",
  "Illustrative finished piece in demo custody.":
    "डेमो स्टोर में रखी तैयार कृति का उदाहरण।",
  "Illustrative finished piece held by the maker.":
    "कारीगर के पास रखी तैयार कृति का उदाहरण।",
  "Illustrative repeatable planter design.":
    "मंज़ूर विकल्पों के साथ दोबारा बनाए जा सकने वाले गमले का उदाहरण।",
  "Illustrative example for discussing a new work.":
    "नई कृति पर चर्चा शुरू करने के लिए एक उदाहरण।",
  "DEMO. Exact piece with simulated store custody.":
    "डेमो। स्टोर में रखी बताई गई एक निश्चित कृति।",
  "DEMO. Confirm availability with the maker before payment.":
    "डेमो। भुगतान से पहले कारीगर से उपलब्धता की पुष्टि करें।",
  "DEMO. Offer uses maker-approved choices and requires confirmation.":
    "डेमो। कारीगर के मंज़ूर विकल्पों में से चुनें। पुष्टि ज़रूरी है।",
  "DEMO. Enquiry begins a discussion. Price follows a maker proposal.":
    "डेमो। पूछताछ से बातचीत शुरू होती है। कीमत कारीगर के प्रस्ताव में आएगी।",
  "Dust with a soft, dry cloth.": "मुलायम, सूखे कपड़े से धूल साफ़ करें।",
  "Expect slight differences in surface and colour.":
    "सतह और रंग में थोड़ा अंतर हो सकता है।",
  "Keep dry and away from prolonged direct sun.":
    "सूखा रखें और लंबे समय तक सीधी धूप से बचाएँ।",
  "The spacing and tone of the woven threads can vary.":
    "बुने धागों के बीच की दूरी और रंग में अंतर हो सकता है।",
};

export function nameIn(locale: Locale, value: string) {
  const rendered = locale === "hi" ? (terms[value] ?? value) : value;
  return rendered.replace(/^(?:DEMO\. |डेमो। )/u, "");
}

export function label(locale: Locale, values: readonly [string, string]) {
  return values[locale === "hi" ? 1 : 0];
}

export function dictionaryLabel(
  locale: Locale,
  labels: Record<string, readonly [string, string]>,
  key: string,
) {
  return Object.hasOwn(labels, key) ? label(locale, labels[key]) : key;
}

export function param(query: SearchParams, key: string) {
  const value = query[key];
  return (Array.isArray(value) ? (value[0] ?? "") : (value ?? ""))
    .trim()
    .slice(0, 120);
}

export function href(
  path: string,
  values: Record<string, string | null | undefined> = {},
) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(values))
    if (value) query.set(key, value);
  return path + (query.size ? "?" + query.toString() : "");
}

export function priceText(locale: Locale, minor: number | null) {
  if (minor === null)
    return local(locale, "Price by proposal", "प्रस्ताव के अनुसार कीमत");
  return new Intl.NumberFormat(locale === "hi" ? "hi-IN" : "en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: minor % 100 ? 2 : 0,
  }).format(minor / 100);
}

const relatedWords = [
  ["ceramic", "ceramics", "pottery", "मृद्भांड", "चीनी मिट्टी"],
  ["clay", "terracotta", "earthenware", "टेराकोटा", "मिट्टी"],
  ["textile", "textiles", "cloth", "fabric", "कपड़ा", "वस्त्र"],
  ["weave", "woven", "weaving", "बुनाई", "बुना"],
  ["woodwork", "carved wood", "woodcraft", "काष्ठकला", "लकड़ी"],
  ["block printing", "block print", "hand print", "छपाई", "छापा"],
] as const;

export function matches(q: string, ...fields: (string | null | undefined)[]) {
  const text = fields
    .filter(Boolean)
    .flatMap((field) => [field, terms[field!]])
    .filter(Boolean)
    .join(" ")
    .normalize("NFKC")
    .toLowerCase();
  return q
    .normalize("NFKC")
    .toLowerCase()
    .split(/\s+/)
    .every(
      (word) =>
        text.includes(word) ||
        relatedWords.some(
          (group) =>
            group.some((term) => term === word) &&
            group.some((term) => text.includes(term)),
        ),
    );
}

export function purchasePath(listing: Listing) {
  if (listing.type === "commission")
    return href("/commission/new", { listing: listing.slug });
  return "/shop/" + listing.slug + "/" + offerTypes[listing.type].intent;
}

function minor(value: string) {
  return /^\d{1,9}(?:\.\d{1,2})?$/.test(value)
    ? Math.round(Number(value) * 100)
    : null;
}

export function filterListings(catalogue: Catalogue, query: SearchParams) {
  const filters = Object.fromEntries(
    [
      "q",
      "craft",
      "region",
      "maker",
      "material",
      "type",
      "min",
      "max",
      "sort",
      "collection",
    ].map((key) => [key, param(query, key)]),
  );
  const min = minor(filters.min);
  const max = minor(filters.max);
  const collection = staffCollections.find(
    (item) => item.id === filters.collection,
  );
  const results = catalogue.listings.filter((item) => {
    const craft = catalogue.crafts.find(({ slug }) => slug === item.craft_slug);
    const region = catalogue.regions.find(
      ({ slug }) => slug === item.region_slug,
    );
    return (
      (!collection || inCollection(item, collection)) &&
      (!filters.craft || filters.craft === item.craft_slug) &&
      (!filters.region || filters.region === item.region_slug) &&
      (!filters.maker || filters.maker === item.maker_slug) &&
      (!filters.material ||
        filters.material.toLowerCase() === item.material.toLowerCase()) &&
      (!filters.type || filters.type === item.type) &&
      (min === null ||
        (item.price_minor !== null && item.price_minor >= min)) &&
      (max === null ||
        (item.price_minor !== null && item.price_minor <= max)) &&
      matches(
        filters.q,
        item.title,
        item.maker,
        item.material,
        item.summary,
        craft?.name,
        region?.name,
        ...offerTypes[item.type].title,
      )
    );
  });
  if (filters.sort === "price-asc" || filters.sort === "price-desc") {
    const direction = filters.sort === "price-asc" ? 1 : -1;
    results.sort((a, b) => {
      if (a.price_minor === null) return b.price_minor === null ? 0 : 1;
      if (b.price_minor === null) return -1;
      return (
        (a.price_minor - b.price_minor) * direction ||
        a.slug.localeCompare(b.slug)
      );
    });
  } else if (filters.sort === "title") {
    results.sort((a, b) => a.title.localeCompare(b.title));
  } else {
    const order = { store: 0, artisan: 1, made_for_you: 2, commission: 3 };
    results.sort(
      (a, b) => order[a.type] - order[b.type] || a.title.localeCompare(b.title),
    );
  }
  return { filters, results, collection };
}
