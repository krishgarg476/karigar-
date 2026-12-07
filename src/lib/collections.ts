import type { Listing } from "../server/data/catalogue.ts";

export const staffCollections = [
  {
    id: "earth-form",
    label: ["Earth & Form", "मिट्टी और आकार"],
    description: [
      "Clay vessels shaped by their rims, shoulders and feet.",
      "किनारों, कंधों और आधार से आकार पाते मिट्टी के पात्र।",
    ],
    cover: "round-shoulder-vessel",
    crafts: ["ceramics"],
  },
  {
    id: "thread-texture",
    label: ["Thread & Texture", "धागा और बनावट"],
    description: [
      "Woven borders, printed repeats and indigo studies.",
      "बुने किनारे, छपे पैटर्न और नील के अध्ययन।",
    ],
    cover: "border-cloth",
    crafts: ["textiles", "block-print"],
  },
  {
    id: "metal-memory",
    label: ["Metal & Memory", "धातु और स्मृति"],
    description: [
      "Hammered surfaces, shallow relief and reflected light.",
      "हथौड़ी के निशान, हल्की उभार और लौटती रोशनी।",
    ],
    cover: "hammered-brass-bowl",
    crafts: ["metalwork"],
  },
  {
    id: "grain-gesture",
    label: ["Grain & Gesture", "लकड़ी की रेखाएँ"],
    description: [
      "Carved wood and forms that keep the grain visible.",
      "उकेरी लकड़ी और उसकी रेखाएँ दिखाते आकार।",
    ],
    cover: "lattice-wood-box",
    crafts: ["woodwork"],
  },
  {
    id: "made-for-you",
    label: ["Made for you", "आपके लिए"],
    description: [
      "Choose from each maker’s approved options.",
      "हर कारीगर के मंज़ूर विकल्पों से चुनें।",
    ],
    cover: "fluted-planter",
    type: "made_for_you",
  },
  {
    id: "commissions",
    label: ["Commission a piece", "नई कृति बनवाएँ"],
    description: [
      "Start with a brief and develop the work with a maker.",
      "एक ब्रीफ़ से शुरू करें और कारीगर के साथ कृति विकसित करें।",
    ],
    cover: "woven-wall-study",
    type: "commission",
  },
] as const;

export type StaffCollection = (typeof staffCollections)[number];
export const inCollection = (item: Listing, collection: StaffCollection) =>
  "type" in collection
    ? item.type === collection.type
    : collection.crafts.some((craft) => craft === item.craft_slug);
