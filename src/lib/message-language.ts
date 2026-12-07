export const messageLanguages = {
  en: "English",
  hi: "Hindi",
  bn: "Bengali",
  "hi-Latn": "Hinglish",
} as const;

export type MessageLanguage = keyof typeof messageLanguages;
export type DetectedLanguage = MessageLanguage | "und";
export const isMessageLanguage = (value: unknown): value is MessageLanguage =>
  typeof value === "string" && Object.hasOwn(messageLanguages, value);

export const voiceLocales: Record<MessageLanguage, string> = {
  en: "en-IN",
  hi: "hi-IN",
  bn: "bn-IN",
  "hi-Latn": "hi-IN",
};

export const conversationExamples = [
  {
    en: "Could you share a photo of the rim?",
    hi: "क्या आप किनारे की तस्वीर साझा कर सकते हैं?",
    bn: "আপনি কি পাত্রের কিনারার একটি ছবি পাঠাতে পারবেন?",
    "hi-Latn": "Kya aap kinare ki photo bhej sakte hain?",
  },
  {
    en: "I can share a photo in daylight.",
    hi: "मैं दिन की रोशनी में एक तस्वीर भेज सकता हूँ।",
    bn: "আমি দিনের আলোতে একটি ছবি পাঠাতে পারি।",
    "hi-Latn": "Main din ki roshni mein ek photo bhej sakta hoon.",
  },
] satisfies Record<MessageLanguage, string>[];
