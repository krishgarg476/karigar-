import type { PublicSection } from "@/lib/routes";

export const locales = ["en", "hi"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en";
export const localeCookie = "karigar_locale";
export const localeLabels: Record<Locale, string> = {
  en: "English",
  hi: "हिन्दी",
};

export function isLocale(value: unknown): value is Locale {
  return locales.some((locale) => locale === value);
}

type Copy = {
  siteDescription: string;
  homeLink: string;
  skip: string;
  primaryNavigation: string;
  supportNavigation: string;
  language: string;
  account: string;
  demo: string;
  planned: string;
  policyDraft: string;
  home: {
    title: string;
    description: string;
    explore: string;
    shop: string;
    browse: string;
  };
  missing: { title: string; description: string; back: string };
  sections: Record<PublicSection, { title: string; description: string }>;
};

export const copy: Record<Locale, Copy> = {
  en: {
    siteDescription:
      "Discover the stories, skill and people behind India’s handmade work.",
    homeLink: "Karigar home",
    skip: "Skip to content",
    primaryNavigation: "Main navigation",
    supportNavigation: "Support and information",
    language: "Site language",
    account: "Account",
    demo: "Project preview · Illustrative collection",
    planned: "Planned",
    policyDraft: "Draft policy",
    home: {
      title: "Every piece begins with a pair of hands.",
      description:
        "Discover the stories, skill and people behind India’s handmade work.",
      explore: "Explore stories",
      shop: "Browse the shop",
      browse: "Browse Karigar",
    },
    missing: {
      title: "Page not found",
      description: "Check the address or return to the Karigar homepage.",
      back: "Back to home",
    },
    sections: {
      explore: {
        title: "Explore",
        description:
          "A journal of craft, materials, making processes and community stories.",
      },
      shop: {
        title: "Shop",
        description:
          "Discover finished pieces, work made to order and new commissions.",
      },
      makers: {
        title: "Meet the Makers",
        description:
          "Get to know the people behind the work through their pieces and practices.",
      },
      search: {
        title: "Search",
        description: "Find artwork, artisans, crafts and stories in one place.",
      },
      about: {
        title: "About",
        description:
          "Karigar’s purpose and how its approach keeps makers in control of their work.",
      },
      "how-it-works": {
        title: "How It Works",
        description:
          "How to discover stories, buy finished work and request something new.",
      },
      contact: {
        title: "Contact",
        description:
          "Contact options for buyers, artisans, general enquiries and partnerships.",
      },
      faq: {
        title: "FAQs",
        description:
          "Answers about accounts, buying, commissions, delivery and support.",
      },
      help: {
        title: "Help & Support",
        description:
          "Find support information and get help with orders and commissions.",
      },
      privacy: {
        title: "Privacy",
        description:
          "The privacy policy will appear here after review and approval.",
      },
      terms: {
        title: "Terms",
        description:
          "The platform and marketplace terms will appear here after review and approval.",
      },
      "sign-in": {
        title: "Sign in",
        description:
          "Sign in with your email and password to access your account.",
      },
      register: {
        title: "Create an account",
        description: "Create an account with your email and a password.",
      },
      recover: {
        title: "Recover your account",
        description: "Use your account email to start password recovery.",
      },
    },
  },
  hi: {
    siteDescription: "भारत में हाथ से बनी कृतियों के पीछे की कहानियाँ, हुनर और लोग जानें।",
    homeLink: "कारीगर का मुख्य पृष्ठ",
    skip: "मुख्य सामग्री पर जाएँ",
    primaryNavigation: "मुख्य नेविगेशन",
    supportNavigation: "सहायता और जानकारी",
    language: "साइट की भाषा",
    account: "खाता",
    demo: "परियोजना की झलक · उदाहरण संग्रह",
    planned: "योजनाबद्ध",
    policyDraft: "नीति का मसौदा",
    home: {
      title: "हर कृति की शुरुआत किसी के हाथों से होती है।",
      description: "भारत में हाथ से बनी कृतियों के पीछे की कहानियाँ, हुनर और लोग जानें।",
      explore: "कहानियाँ देखें",
      shop: "दुकान देखें",
      browse: "कारीगर देखें",
    },
    missing: {
      title: "पृष्ठ नहीं मिला",
      description: "पता जाँचें या कारीगर के मुख्य पृष्ठ पर लौटें।",
      back: "मुख्य पृष्ठ पर लौटें",
    },
    sections: {
      explore: {
        title: "खोजें",
        description:
          "शिल्प, सामग्री, बनाने की विधियों और समुदाय की कहानियों की पत्रिका।",
      },
      shop: {
        title: "दुकान",
        description:
          "तैयार कृतियाँ देखें, पसंद के विकल्प चुनें या नई कृति बनवाने का अनुरोध करें।",
      },
      makers: {
        title: "कारीगरों से मिलें",
        description: "कारीगरों को उनके काम और काम करने के तरीकों के ज़रिए जानें।",
      },
      search: {
        title: "तलाश",
        description: "कृतियाँ, कारीगर, शिल्प और कहानियाँ एक ही जगह खोजें।",
      },
      about: {
        title: "हमारे बारे में",
        description:
          "कारीगर का उद्देश्य और अपने काम पर कारीगरों का अधिकार बनाए रखने का तरीका।",
      },
      "how-it-works": {
        title: "यह कैसे काम करता है",
        description:
          "कहानियाँ पढ़ने, तैयार कृतियाँ खरीदने और नई कृति बनवाने का तरीका जानें।",
      },
      contact: {
        title: "संपर्क",
        description:
          "खरीदारों, कारीगरों, सामान्य पूछताछ और साझेदारी के लिए संपर्क विकल्प।",
      },
      faq: {
        title: "अक्सर पूछे जाने वाले सवाल",
        description: "खातों, खरीदारी, कृति बनवाने, डिलीवरी और सहायता से जुड़े जवाब।",
      },
      help: {
        title: "मदद और सहायता",
        description:
          "सहायता की जानकारी पाएँ और ऑर्डर व नई कृतियों के अनुरोधों के लिए मदद लें।",
      },
      privacy: {
        title: "गोपनीयता",
        description: "समीक्षा और मंज़ूरी के बाद गोपनीयता नीति यहाँ प्रकाशित होगी।",
      },
      terms: {
        title: "शर्तें",
        description:
          "समीक्षा और मंज़ूरी के बाद मंच और बाज़ार की शर्तें यहाँ प्रकाशित होंगी।",
      },
      "sign-in": {
        title: "साइन इन करें",
        description: "अपने खाते में जाने के लिए ईमेल और पासवर्ड से साइन इन करें।",
      },
      register: {
        title: "खाता बनाएँ",
        description: "अपने ईमेल और पासवर्ड से खाता बनाएँ।",
      },
      recover: {
        title: "खाता वापस पाएँ",
        description: "पासवर्ड वापस पाने की प्रक्रिया अपने खाते के ईमेल से शुरू करें।",
      },
    },
  },
};
