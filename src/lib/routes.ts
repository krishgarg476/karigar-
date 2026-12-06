export const primarySections = ["explore", "shop", "makers"] as const;

export const supportSections = [
  "about",
  "how-it-works",
  "contact",
  "faq",
  "help",
  "privacy",
  "terms",
] as const;

export const accountSections = ["sign-in", "register", "recover"] as const;

export const publicSections = [
  ...primarySections,
  "search",
  ...supportSections,
  ...accountSections,
] as const;

export type PublicSection = (typeof publicSections)[number];

export function isPublicSection(value: string): value is PublicSection {
  return publicSections.some((section) => section === value);
}
