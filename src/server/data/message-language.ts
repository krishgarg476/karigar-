import {
  conversationExamples,
  isMessageLanguage,
  type DetectedLanguage,
  type MessageLanguage,
} from "../../lib/message-language.ts";

export type Translation = {
  provider: string;
  status: "original" | "translated" | "unavailable" | "review" | "failed";
  rendered: string | null;
};
export interface ConversationLanguageProvider {
  name: string;
  detect(text: string): Promise<DetectedLanguage>;
  translate(
    text: string,
    source: DetectedLanguage,
    target: MessageLanguage,
  ): Promise<Translation>;
}

const normalize = (value: string) =>
  value.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
const words =
  /\b(?:aap|kya|main|mein|hain|hai|hoon|kar|sakta|sakte|bhej|roshni|nahi|chahiye|mera|mujhe)\b/gi;
const english =
  /\b(?:the|need|please|could|would|you|can|have|is|will|from|at|an|for|thanks|hello|are|send|shipping|price|photo)\b/i;

export const sampleLanguageProvider: ConversationLanguageProvider = {
  name: "sample-phrasebook",
  async detect(text) {
    const value = normalize(text);
    for (const entry of conversationExamples) {
      const match = Object.entries(entry).find(
        ([, example]) => normalize(example) === value,
      )?.[0];
      if (isMessageLanguage(match)) return match;
    }
    const bengali = /\p{Script=Bengali}/u.test(value);
    const devanagari = /\p{Script=Devanagari}/u.test(value);
    if (bengali && !devanagari) return "bn";
    if (devanagari && !bengali) return "hi";
    if ((value.match(words) ?? []).length >= 2) return "hi-Latn";
    if (
      /^[\p{Script=Latin}\p{Script=Common}\p{Script=Inherited}]+$/u.test(
        value,
      ) &&
      english.test(value)
    )
      return "en";
    return "und";
  },
  async translate(text, source, target) {
    if (source === target)
      return { provider: this.name, status: "original", rendered: null };
    const sample =
      source !== "und" &&
      conversationExamples.find(
        (row) => normalize(row[source]) === normalize(text),
      );
    return sample
      ? { provider: this.name, status: "translated", rendered: sample[target] }
      : { provider: this.name, status: "unavailable", rendered: null };
  },
};

export const mayChangeTerms = (value: string) =>
  !conversationExamples.some((row) =>
    Object.values(row).some((sample) => normalize(sample) === normalize(value)),
  ) &&
  /[₹৳$€\p{Nd}]|\b(?:price|cost|advance|payment|approve|accept|confirm|cancel|deadline|dispatch|delivery|deposit|days|week|quantity|final|rupaye|daam|paisa|tareekh|manzoor|bhugtan|kitne)\b|(?:कीमत|भुगतान|अग्रिम|मंज़ूर|तारीख|दिन|रद्द|দাম|টাকা|আগাম|তারিখ|দিন|বাতিল|সম্মতি)/iu.test(
    value,
  );
