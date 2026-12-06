export type EditorialImage = {
  src: string;
  width: number;
  height: number;
  alt: string;
  altHi: string;
};

export function editorialImage(
  path: string,
  width: number,
  height: number,
  alt: string,
  altHi: string,
): EditorialImage {
  return { src: "/assets/" + path + ".webp", width, height, alt, altHi };
}

export const imagePack = {
  arrival: editorialImage(
    "images/hero/hero-01-b01-potter-hands",
    1280,
    720,
    "Hands shaping clay on a wheel in warm workshop light",
    "गर्म रोशनी में चाक पर मिट्टी को आकार देते हाथ",
  ),
  arrivalMobile: editorialImage(
    "images/hero/hero-01-b01-potter-hands-mobile",
    540,
    960,
    "Hands shaping clay on a wheel in warm workshop light",
    "गर्म रोशनी में चाक पर मिट्टी को आकार देते हाथ",
  ),
  clay: editorialImage(
    "sequences/clay/keyframes/seq-01-d02-prepared-clay",
    960,
    800,
    "A mound of prepared clay on a pottery wheel",
    "चाक पर रखी तैयार मिट्टी",
  ),
  formed: editorialImage(
    "sequences/clay/keyframes/seq-01-d03-formed-vessel",
    960,
    800,
    "A formed clay vessel with a wide shoulder and narrow neck",
    "चौड़े उभार और संकरी गर्दन वाला मिट्टी का पात्र",
  ),
  vessel: editorialImage(
    "images/catalogue/img-04-d-terracotta-vessel",
    640,
    800,
    "Terracotta vessel with a rounded shoulder and flared rim",
    "गोल उभार और फैले किनारे वाला टेराकोटा पात्र",
  ),
  gallery: editorialImage(
    "images/gallery/model-02-d06-sandstone-gallery",
    960,
    540,
    "An imagined sandstone gallery with ceramics and indigo cloth on display",
    "चीनी मिट्टी की कृतियों और नीले कपड़े वाली काल्पनिक बलुआ पत्थर की दीर्घा",
  ),
  indigo: editorialImage(
    "textures/tex-01-e05-indigo-cotton",
    768,
    768,
    "Close view of indigo pigment across cotton fibres",
    "सूती रेशों पर फैले नील का नज़दीकी दृश्य",
  ),
  potter: editorialImage(
    "images/makers/img-02-b04-potter-portrait",
    640,
    800,
    "Illustrative portrait of a potter standing in a workshop",
    "कार्यशाला में खड़े एक कुम्हार का उदाहरण चित्र",
  ),
  weaver: editorialImage(
    "images/makers/img-02-g15-textile-weaver",
    320,
    400,
    "Illustrative portrait of a weaver working with thread",
    "धागे के साथ काम करती बुनकर का उदाहरण चित्र",
  ),
  bowl: editorialImage(
    "images/catalogue/img-04-g13-stacked-ceramic-bowls",
    400,
    400,
    "Two low earthenware bowls stacked to show their shallow profile",
    "उथला आकार दिखाने के लिए एक-दूसरे पर रखे दो मिट्टी के कटोरे",
  ),
  cloth: editorialImage(
    "images/catalogue/img-04-g08-indigo-woven-textile",
    320,
    400,
    "Folded indigo textile with a patterned border and fringe",
    "बॉर्डर और झालर वाला तह किया नीला कपड़ा",
  ),
  flutedPlanter: editorialImage(
    "images/catalogue/fluted-planter",
    1122,
    1402,
    "Fluted terracotta planter on a sunlit stone ledge",
    "धूप वाली पत्थर की चौकी पर खाँचेदार टेराकोटा गमला",
  ),
  wovenWallStudy: editorialImage(
    "images/catalogue/woven-wall-study",
    1122,
    1402,
    "Indigo and cream geometric woven wall hanging with fringe on a wooden rail",
    "लकड़ी की छड़ पर टँगी नीले और क्रीम रंग की ज्यामितीय बुनी कृति, नीचे झालर के साथ",
  ),
  loom: editorialImage(
    "images/process/img-03-g20-loom-threads",
    320,
    400,
    "Indigo threads stretched on a loom",
    "करघे पर तने नीले धागे",
  ),
} as const;

export function catalogueThumbnail(assetPath?: string | null) {
  if (
    assetPath === imagePack.flutedPlanter.src ||
    assetPath === imagePack.wovenWallStudy.src
  ) {
    return {
      src: assetPath.replace(/\.webp$/, "-thumb.webp"),
      width: 561,
      height: 701,
    };
  }
}
