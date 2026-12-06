export const visualBriefFee = 18000;
export const referenceLimit = 700 * 1024;
export const audioLimit = 1024 * 1024;
export const sampleBuyerMessage =
  "Could you make a woven wall hanging in indigo and natural cotton?";
export const sampleMakerReply =
  "हाँ, मैं नील और प्राकृतिक सूत में दीवार की सजावट बना सकती हूँ।";
export const commissionTranslations = [
  {
    from: "en",
    to: "hi",
    original: sampleBuyerMessage,
    translated: "क्या आप नील और प्राकृतिक सूत में दीवार की सजावट बना सकती हैं?",
  },
  {
    from: "hi",
    to: "en",
    original: sampleMakerReply,
    translated: "Yes, I can make a wall hanging in indigo and natural cotton.",
  },
] as const;

export const briefFields = [
  ["object", "Object and use", "कृति और उपयोग"],
  ["dimensions", "Dimensions", "आकार"],
  ["materials", "Materials and colours", "सामग्री और रंग"],
  ["requirements", "Must-haves", "ज़रूरी बातें"],
  ["flexibility", "What can vary", "क्या बदल सकता है"],
] as const;
export type Brief = Record<(typeof briefFields)[number][0], string> & {
  budgetMin: number;
  budgetMax: number;
  date: string;
};
export type ReferenceRoute = "digital" | "physical";
export const proposalFields = [
  ["design", "Deliverable and design", "कृति और डिज़ाइन"],
  [
    "specification",
    "Guaranteed materials, dimensions and choices",
    "तय सामग्री, आकार और विकल्प",
  ],
  ["variation", "Handmade variation", "हस्तनिर्मित भिन्नता"],
  ["timing", "Making and dispatch estimate", "बनाने और भेजने का अनुमान"],
  ["revisions", "Included revisions", "शामिल संशोधन"],
  [
    "cancellation",
    "Stage-based cancellation terms",
    "चरण के अनुसार रद्द करने की शर्तें",
  ],
] as const;
export type ProposalInput = Record<
  (typeof proposalFields)[number][0],
  string
> & {
  artwork: number;
  service: number;
  shipping: number;
  advance: number;
  materialsAdvance: number;
  language: "en" | "hi";
  buyerText?: Record<(typeof proposalFields)[number][0], string>;
};
export type ProposalTerms = ProposalInput & {
  total: number;
  balance: number;
  references: string[];
};
