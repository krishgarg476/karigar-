import { editorialImage } from "../../lib/editorial-assets.ts";
import type { EditorialImage } from "../../lib/editorial-assets.ts";
import type { Story } from "./catalogue.ts";
import type { OptionRules } from "../../lib/commerce.ts";

const photo = (
  file: string,
  alt: string,
  hi: string,
  width = 320,
  height = 400,
) => editorialImage("images/" + file, width, height, alt, hi);

export const showcaseCrafts = [
  [
    "block-print",
    "Block printing",
    "Studies in repeated impressions, spacing and the edges where a block meets cloth.",
  ],
  [
    "woodwork",
    "Woodwork",
    "Small assembled and carved objects that keep the grain and tool marks visible.",
  ],
  [
    "metalwork",
    "Metalwork",
    "Worked brass surfaces arranged around relief, reflection and silhouette.",
  ],
] as const;

export const showcaseMakers = [
  {
    slug: "kiln-margin",
    name: "Kiln Margin",
    region: "jaipur",
    craft: "ceramics",
    biography:
      "A fictional ceramics studio that treats glaze as a second drawing. A cobalt flower sits sharply against white on one piece. On another, blue runs into the buff body and decides where the picture ends.",
    portrait: photo(
      "makers/img-02-g16-ceramic-painter",
      "Illustrative ceramic painter applying cobalt motifs to a rounded jar",
      "गोल पात्र पर नीली आकृतियाँ बनाते चीनी मिट्टी के चित्रकार का उदाहरण",
    ),
  },
  {
    slug: "carved-grain",
    name: "Carved Grain",
    region: "prayagraj",
    craft: "woodwork",
    biography:
      "A fictional wood workshop working at the scale of a shelf or a bedside table. Its carved box uses a dense field of leaves around a quiet latch, while the bookends let the exposed grain carry the shape.",
    portrait: photo(
      "makers/img-02-g14-woodcraft-artisan",
      "Illustrative woodworker carving a patterned panel by hand",
      "हाथ से पैटर्न उकेरते लकड़ी के कारीगर का उदाहरण",
    ),
  },
  {
    slug: "ochre-repeat",
    name: "Ochre Repeat",
    region: "jaipur",
    craft: "block-print",
    biography:
      "A fictional print table that works with a small vocabulary of petals, borders and intervals. A dense scarlet cloth and a spare ochre panel show how the same approach to repetition can give two very different rhythms.",
    portrait: photo(
      "makers/img-02-g17-block-print-artisan",
      "Illustrative textile printer pressing a carved wooden block onto cotton",
      "सूती कपड़े पर लकड़ी का छापा लगाती कारीगर का उदाहरण",
    ),
  },
  {
    slug: "hammer-and-hollow",
    name: "Hammer & Hollow",
    region: "prayagraj",
    craft: "metalwork",
    biography:
      "A fictional brass workshop with two points of focus. Raised marks scatter light across bowls and trays, while crisp cast detail gathers it on the neck and feathers of a small peacock.",
  },
] as const;

type Piece = {
  slug: string;
  maker: string;
  title: string;
  material: string;
  dimensions: string | null;
  summary: string;
  image: EditorialImage;
  care: string;
  variation: string;
} & (
  | { type: "store" | "artisan"; minor: number }
  | { type: "made_for_you"; minor: number; rules: OptionRules }
  | { type: "commission"; minor: null }
);

const dryClay = "Dust with a soft, dry cloth. For decorative use.";
const dryBrass = "Wipe with a dry, soft cloth. A patina may develop over time.";
const dryWood = "Dust with a soft cloth and keep away from standing water.";
const shadeCotton = "Keep dry and away from prolonged direct sun.";
const glazeVariation =
  "Glaze gathers unevenly at edges and changes tone across the form.";
const clothVariation = "Spacing and tone can vary across the cloth.";

function sizeChoices(
  baseDays: number,
  standard: [string, string],
  large: [string, string],
  minor: number,
  days: number,
): OptionRules {
  return {
    baseDays,
    groups: [
      {
        id: "size",
        label: "Size",
        hi: "आकार",
        options: [
          {
            id: "standard",
            label: standard[0],
            hi: standard[1],
            minor: 0,
            days: 0,
          },
          { id: "large", label: large[0], hi: large[1], minor, days },
        ],
      },
    ],
    excluded: [],
  };
}

export const showcasePieces: Piece[] = [
  {
    slug: "round-shoulder-vessel",
    maker: "courtyard-clay",
    title: "Round shoulder vessel",
    material: "Clay",
    dimensions: "24 × 22 cm",
    type: "store",
    minor: 360000,
    summary:
      "A narrow foot lifts a full terracotta shoulder toward an outward lip. Fine wheel lines remain legible across the clay, especially where the light falls across the belly.",
    image: photo(
      "catalogue/img-04-d-terracotta-vessel",
      "Rounded terracotta vessel with fine wheel lines and a narrow flared lip",
      "चाक की बारीक रेखाओं और फैले मुँह वाला गोल टेराकोटा पात्र",
      640,
      800,
    ),
    care: dryClay,
    variation:
      "The pictured profile is the reference for this singular fictional piece.",
  },
  {
    slug: "flower-cut-vessel",
    maker: "courtyard-clay",
    title: "Flower-cut vessel",
    material: "Clay",
    dimensions: "27 × 20 cm",
    type: "artisan",
    minor: 480000,
    summary:
      "A field of incised petals stops just below the neck, leaving a plain band at the mouth. Side light makes the cuts read as pale edges on an otherwise warm earthen surface.",
    image: photo(
      "catalogue/img-04-g05-carved-terracotta-vessel",
      "Tall terracotta vessel with a field of incised floral motifs",
      "फूलों की उकेरी आकृतियों वाला लंबा टेराकोटा पात्र",
    ),
    care: dryClay,
    variation:
      "Tool marks and firing tone stay visible across the fictional piece.",
  },
  {
    slug: "blue-flower-jar",
    maker: "kiln-margin",
    title: "Blue flower jar",
    material: "Glazed ceramic",
    dimensions: "19 × 21 cm",
    type: "artisan",
    minor: 520000,
    summary:
      "Cobalt flower clusters fill the wide body of a lidded jar. Fine blue bands mark where the shoulder, lid and knob meet, keeping the silhouette legible through the painted surface.",
    image: photo(
      "catalogue/img-04-g06-blue-painted-jar",
      "Lidded white jar densely painted with cobalt flowers",
      "नीले फूलों से सजा सफ़ेद ढक्कनदार पात्र",
      400,
      400,
    ),
    care: dryClay,
    variation:
      "Slight differences in cobalt saturation are part of the illustrative surface.",
  },
  {
    slug: "brass-peacock",
    maker: "hammer-and-hollow",
    title: "Brass peacock",
    material: "Brass",
    dimensions: "22 × 16 × 8 cm",
    type: "store",
    minor: 540000,
    summary:
      "A small standing peacock has its tail folded close. Engraved feather lines follow the flank, while the slender neck catches a single bright edge above the dark base.",
    image: photo(
      "catalogue/img-04-g07-brass-peacock",
      "Standing brass peacock with a raised crest and engraved feathers",
      "उभरी कलगी और उकेरे पंखों वाला पीतल का मोर",
    ),
    care: dryBrass,
    variation:
      "The warm and dark areas in the illustration show the contrast of the intended finish.",
  },
  {
    slug: "lattice-wood-box",
    maker: "carved-grain",
    title: "Lattice wood box",
    material: "Wood",
    dimensions: "20 × 14 × 12 cm",
    type: "artisan",
    minor: 410000,
    summary:
      "Leaf-shaped recesses cover the lid and sides of a small wooden box. A plain border and a dark metal latch leave room for the eye to pause between the densely cut surfaces.",
    image: photo(
      "catalogue/img-04-g09-carved-wooden-box",
      "Carved wooden box with a leaf lattice and dark latch",
      "पत्तियों की जाली और गहरी कुंडी वाला नक्काशीदार लकड़ी का डिब्बा",
      400,
      400,
    ),
    care: dryWood,
    variation: "Grain and small tool marks show through the finish.",
  },
  {
    slug: "hammered-brass-bowl",
    maker: "hammer-and-hollow",
    title: "Hammered brass bowl",
    material: "Brass",
    dimensions: "18 × 8 cm",
    type: "store",
    minor: 290000,
    summary:
      "Shallow hammer marks give the wall of this brass bowl a broken reflection. Its broad mouth picks up light in one continuous line, against the small glints running across the body.",
    image: photo(
      "catalogue/img-04-g10-hammered-brass-bowl",
      "Round brass bowl with shallow hammered dimples",
      "हथौड़े की हल्की छाप वाला गोल पीतल का कटोरा",
      400,
      400,
    ),
    care: dryBrass,
    variation: "The reflected colour changes with the room and angle of light.",
  },
  {
    slug: "pierced-clay-lantern",
    maker: "courtyard-clay",
    title: "Pierced clay lantern",
    material: "Clay",
    dimensions: "19 × 15 cm",
    type: "artisan",
    minor: 330000,
    summary:
      "An open lattice carries all the way around this domed terracotta cover. The pierced field narrows toward a solid tip, with an uncut foot to ground the pattern. Display with an LED light only.",
    image: photo(
      "catalogue/img-04-g11-pierced-clay-lantern",
      "Domed terracotta lantern cover with open cutwork and a solid tip",
      "जालीदार कटाव और ठोस नोक वाला गुंबदाकार टेराकोटा आवरण",
    ),
    care: "Dust gently and use only with a cool LED light.",
    variation:
      "The size and spacing of the cut openings vary slightly across the form.",
  },
  {
    slug: "madder-repeat-cloth",
    maker: "ochre-repeat",
    title: "Madder repeat cloth",
    material: "Cotton",
    dimensions: "92 × 72 cm",
    type: "artisan",
    minor: 280000,
    summary:
      "Red flowers and small leaves sit close on an unbleached cotton ground. The field looks almost solid from a distance, then separates into distinct impressions where the cloth folds. Madder describes the colour in this demo.",
    image: photo(
      "catalogue/img-04-g12-red-printed-textile",
      "Draped cotton with small repeating red flowers on a cream ground",
      "क्रीम रंग की ज़मीन पर लाल फूलों की छपाई वाला लहराता सूती कपड़ा",
    ),
    care: shadeCotton,
    variation:
      "Small offsets and edge softness are part of the illustrated repeat.",
  },
  {
    slug: "blue-run-glaze-vessel",
    maker: "kiln-margin",
    title: "Blue-run glaze vessel",
    material: "Glazed ceramic",
    dimensions: "Example: 16 × 15 cm",
    type: "made_for_you",
    minor: 390000,
    summary:
      "Thin cobalt runnels fall from the neck down a pale, rounded shoulder. The glaze is drawn largely by gravity, which makes the placement of each blue line part of the making.",
    image: photo(
      "model-references/model-01-g22-blue-glazed-vessel",
      "Rounded pale vase with narrow blue glaze trails falling from the neck",
      "गर्दन से उतरती नीली ग्लेज़ की धारियों वाला हल्का गोल पात्र",
    ),
    care: dryClay,
    variation: glazeVariation,
    rules: sizeChoices(
      17,
      ["Small · 16 × 15 cm", "छोटा · 16 × 15 सेमी"],
      ["Tall · 23 × 19 cm", "लंबा · 23 × 19 सेमी"],
      85000,
      5,
    ),
  },
  {
    slug: "pierced-shoulder-study",
    maker: "courtyard-clay",
    title: "Pierced shoulder study",
    material: "Clay",
    dimensions: null,
    type: "commission",
    minor: null,
    summary:
      "A round earthen body is cut into an open network beneath an intact neck. Use this form as a reference when discussing the balance of open and solid clay for a new decorative work.",
    image: photo(
      "model-references/model-01-g23-pierced-terracotta-form",
      "Round terracotta form with a pierced body and an intact short neck",
      "छिद्रित गोल देह और साबुत छोटी गर्दन वाला टेराकोटा रूप",
    ),
    care: dryClay,
    variation:
      "The maker specifies the aperture pattern, size and clearances in the proposal.",
  },
  {
    slug: "ceramic-ring-study",
    maker: "kiln-margin",
    title: "Ceramic ring study",
    material: "Glazed ceramic",
    dimensions: null,
    type: "commission",
    minor: null,
    summary:
      "A single thick loop frames an opening just off centre. Pale slip settles into the inner curve and leaves parts of the brown edge visible. Use the image to discuss proportion, finish and how the piece should stand.",
    image: photo(
      "model-references/model-01-g24-ceramic-ring-sculpture",
      "Thick ceramic ring sculpture with a pale face and exposed earthen edge",
      "हल्की सतह और मिट्टी के खुले किनारे वाली मोटी छल्लेनुमा कृति",
    ),
    care: dryClay,
    variation:
      "The maker specifies the balance, glaze and display orientation in the proposal.",
  },
  {
    slug: "blue-earth-vase",
    maker: "kiln-margin",
    title: "Blue-earth vase",
    material: "Glazed ceramic",
    dimensions: "Example: 18 × 16 cm",
    type: "made_for_you",
    minor: 430000,
    summary:
      "A broad band of midnight-blue glaze covers the shoulder and breaks into brown where it meets the pale foot. The low neck leaves the wide transition between glazed and bare clay as the main event.",
    image: photo(
      "model-references/model-01-g25-blue-earth-glaze-vase",
      "Rounded vase with a broad dark blue glaze band over a pale clay foot",
      "हल्के मिट्टी के आधार के ऊपर गहरी नीली ग्लेज़ की चौड़ी पट्टी वाला पात्र",
    ),
    care: dryClay,
    variation: glazeVariation,
    rules: sizeChoices(
      19,
      ["Small · 18 × 16 cm", "छोटा · 18 × 16 सेमी"],
      ["Large · 25 × 22 cm", "बड़ा · 25 × 22 सेमी"],
      105000,
      6,
    ),
  },
  {
    slug: "brass-ripple-tray",
    maker: "hammer-and-hollow",
    title: "Brass ripple tray",
    material: "Brass",
    dimensions: "Example: 27 × 18 cm",
    type: "made_for_you",
    minor: 340000,
    summary:
      "Three low ripples travel across the floor of an oval brass tray. Its rolled rim is kept simple so the shallow relief can pick up light as the viewing angle changes.",
    image: photo(
      "catalogue/demo-expansion/brass-ripple-tray",
      "Oval brass tray with a rolled rim and shallow concentric ripples",
      "मुड़े किनारे और उथली लहरों वाली अंडाकार पीतल की तश्तरी",
      800,
      1000,
    ),
    care: dryBrass,
    variation:
      "Fine finishing marks and the tone of the brass vary with each example.",
    rules: sizeChoices(
      14,
      ["Small · 27 × 18 cm", "छोटी · 27 × 18 सेमी"],
      ["Wide · 36 × 24 cm", "चौड़ी · 36 × 24 सेमी"],
      90000,
      4,
    ),
  },
  {
    slug: "bookend-arch",
    maker: "carved-grain",
    title: "Split arch bookends",
    material: "Wood",
    dimensions: "11 × 8 × 14 cm each",
    type: "artisan",
    minor: 450000,
    summary:
      "Two wooden bookends suggest a single arch when brought together. A narrow gap reveals their stepped inner edges, and the outside curves leave the sweep of the grain visible.",
    image: photo(
      "catalogue/demo-expansion/bookend-arch",
      "Paired wooden bookends with facing carved arch profiles",
      "आमने-सामने रखे मेहराब के आकार के लकड़ी के बुकएंड",
      800,
      1000,
    ),
    care: dryWood,
    variation: "The two pieces keep the different grain patterns of the wood.",
  },
  {
    slug: "marigold-print-panel",
    maker: "ochre-repeat",
    title: "Marigold print panel",
    material: "Cotton",
    dimensions: null,
    type: "commission",
    minor: null,
    summary:
      "Small ochre petal shapes run down an undyed cotton panel. A pair of thin rust bands near the hem gives the eye a place to stop. The illustration is a starting point for discussing the width, spacing and hanging method.",
    image: photo(
      "catalogue/demo-expansion/marigold-print-panel",
      "Hanging cotton panel with ochre petals and two thin rust bands",
      "गेरुए फूलों और दो पतली जंग-रंगी पट्टियों वाला टँगा सूती पैनल",
      800,
      1000,
    ),
    care: shadeCotton,
    variation:
      "Motif spacing, hanging method and finished size are settled in the proposal.",
  },
  {
    slug: "warp-stripe-runner",
    maker: "river-loom",
    title: "Warp stripe runner",
    material: "Cotton",
    dimensions: "Example: 90 × 32 cm",
    type: "made_for_you",
    minor: 290000,
    summary:
      "Three indigo stripes run close to each long edge, leaving a wide oatmeal-coloured centre. The stripes carry through to the short faces, where the ends are gathered into twisted fringe.",
    image: photo(
      "catalogue/demo-expansion/warp-stripe-runner",
      "Oatmeal cotton runner with indigo edge stripes and twisted fringe",
      "किनारों पर नीली धारियों और बटी झालर वाला हल्का सूती रनर",
      800,
      1000,
    ),
    care: shadeCotton,
    variation: clothVariation,
    rules: sizeChoices(
      13,
      ["Short · 90 × 32 cm", "छोटा · 90 × 32 सेमी"],
      ["Long · 130 × 32 cm", "लंबा · 130 × 32 सेमी"],
      65000,
      4,
    ),
  },
  {
    slug: "black-rim-dish",
    maker: "courtyard-clay",
    title: "Black rim dish",
    material: "Terracotta with dark slip",
    dimensions: "26 × 4 cm",
    type: "artisan",
    minor: 240000,
    summary:
      "A shallow clay dish traced by one dark line. The curve of the rim and the faint throwing lines remain visible in warm side light.",
    image: photo(
      "catalogue/demo-expansion/black-rim-dish",
      "Shallow terracotta dish with a dark line just inside its rim",
      "किनारे के भीतर गहरी रेखा वाली उथली मिट्टी की थाली",
      800,
      1000,
    ),
    care: dryClay,
    variation:
      "The dark line follows the thrown rim and varies slightly in width.",
  },
  {
    slug: "limewash-lidded-jar",
    maker: "kiln-margin",
    title: "Pale lidded jar",
    material: "Terracotta with a chalk-toned finish",
    dimensions: "18 × 12 cm",
    type: "artisan",
    minor: 310000,
    summary:
      "A low cylindrical jar with a flat lid. The pale surface stops short of the foot and leaves the terracotta knob exposed.",
    image: photo(
      "catalogue/demo-expansion/limewash-lidded-jar",
      "Low pale jar with a flat lid and exposed terracotta knob and foot",
      "समतल ढक्कन और मिट्टी की दिखती पकड़ वाला हल्के रंग का पात्र",
      800,
      1000,
    ),
    care: dryClay,
    variation:
      "The chalk-toned surface retains fine streaks and small variations.",
  },
];

export type ShowcaseStory = {
  slug: string;
  title: string;
  maker: string;
  craft: string;
  subject: Story["subject"];
  format: Story["format"];
  body: string;
  pieces: string[];
  image: EditorialImage;
  extra?: EditorialImage;
};

export const showcaseStories: ShowcaseStory[] = [
  {
    slug: "a-line-inside-the-rim",
    title: "A line inside the rim",
    maker: "courtyard-clay",
    craft: "ceramics",
    subject: "piece",
    format: "article",
    body: "From above, the dark band near the rim is a single circle. Lower the viewing angle and it becomes two arcs. A broad arc near the back frames the dish, while the front edge almost disappears from sight. It is a small addition that makes the whole object easier to read.\n\nCompare the dark line with the fine circular marks farther down. The marks follow the shallow floor, while the more deliberate band sits where the wall starts to lift. In the illustration, warm light brings out both without filling the bowl with glare. The study is a useful way to see how much the edge can do on a form with very little depth.",
    pieces: ["black-rim-dish", "low-clay-bowl"],
    image: photo(
      "catalogue/demo-expansion/black-rim-dish",
      "Illustrated terracotta dish seen from above at an angle",
      "तिरछे ऊपर से दिखती मिट्टी की थाली का चित्रण",
      800,
      1000,
    ),
  },
  {
    slug: "where-the-finish-stops",
    title: "Where the finish stops",
    maker: "kiln-margin",
    craft: "ceramics",
    subject: "piece",
    format: "article",
    body: "The eye can follow two narrow seams around the pale lidded jar. One separates the lid from the wall. The other, lower down, marks where the pale surface gives way to a line of terracotta. In a front view the seams look parallel, even though they describe different parts of the object.\n\nThe small uncoated knob repeats the foot’s colour at the top. That narrow connection holds the pale area between them. The photograph-like illustration is a study of how the placement of a finish can carry a shape. The colour gives the viewer a way to read the edges, even in a room with little contrast.",
    pieces: ["limewash-lidded-jar", "blue-run-glaze-vessel"],
    image: photo(
      "catalogue/demo-expansion/limewash-lidded-jar",
      "Illustrated pale lidded jar with matching clay at the knob and foot",
      "पकड़ और तल पर एक जैसे मिट्टी के रंग वाला हल्का पात्र",
      800,
      1000,
    ),
  },
  {
    slug: "hands-on-the-wheel",
    title: "Where the shoulder begins",
    maker: "courtyard-clay",
    craft: "ceramics",
    subject: "process",
    format: "mixed",
    body: "The shoulder of a vessel is where its silhouette changes from rising to turning inward. In the illustrated wheel study, both hands work close to that bend. The clay above it still has to carry the neck and lip.\n\nThe finished study holds the curve low enough to leave a long, sloping shoulder. Turn the form a little under side light and the wheel lines become visible. On the low bowl they read horizontally. Here, they travel around a volume tall enough to cast a shadow of its own.",
    pieces: ["round-shoulder-vessel", "low-clay-bowl"],
    image: photo(
      "process/img-03-g04-shaping-vessel",
      "Hands shaping the narrow neck of an earthenware vessel on a wheel",
      "चाक पर मिट्टी के पात्र की संकरी गर्दन बनाते हाथ",
    ),
  },
  {
    slug: "reading-a-clay-surface",
    title: "Reading a clay surface",
    maker: "courtyard-clay",
    craft: "ceramics",
    subject: "craft",
    format: "gallery",
    body: "Sidelight makes a raised edge bright and sends the cut beside it into shadow. In the floral study, that narrow change is enough to separate two petals in the same material.\n\nThe carved vessel keeps most of its wall intact and uses the surface as a drawing. The lantern takes the opposite approach. It cuts openings all the way through and leaves the clay between them to carry the outline. The detail image is a separate material study.",
    pieces: [
      "flower-cut-vessel",
      "pierced-clay-lantern",
      "pierced-shoulder-study",
    ],
    image: photo(
      "details/img-07-g26-carved-clay-floral-detail",
      "Close study of raised flower petals on a terracotta surface",
      "टेराकोटा पर उभरी पंखुड़ियों का नज़दीकी अध्ययन",
      480,
      480,
    ),
    extra: photo(
      "catalogue/img-04-g11-pierced-clay-lantern",
      "Separate illustration of a clay dome with cut-through openings",
      "आर-पार जाली वाले मिट्टी के गुंबद का अलग उदाहरण",
    ),
  },
  {
    slug: "where-the-blue-stops",
    title: "Where the blue stops",
    maker: "kiln-margin",
    craft: "ceramics",
    subject: "piece",
    format: "gallery",
    body: "One vessel wears blue as narrow trails. The other holds it in a single dark band across the shoulder. Both leave a pale base visible, but the boundary in the first is drawn out and in the second it is compact.\n\nThese two design references approach the same question from different ends. How much of the clay should stay open to view? The quiet foot can do as much to define the body as the glaze above it.",
    pieces: ["blue-run-glaze-vessel", "blue-earth-vase"],
    image: photo(
      "model-references/model-01-g22-blue-glazed-vessel",
      "Pale vase with blue glaze trailing down the shoulder",
      "कंधे से उतरती नीली ग्लेज़ वाला हल्का पात्र",
    ),
    extra: photo(
      "model-references/model-01-g25-blue-earth-glaze-vase",
      "Separate vase design with a broad blue shoulder band",
      "नीली चौड़ी पट्टी वाले पात्र की अलग डिज़ाइन",
    ),
  },
  {
    slug: "drawing-around-a-jar",
    title: "Drawing around a jar",
    maker: "kiln-margin",
    craft: "ceramics",
    subject: "maker",
    format: "mixed",
    body: "A pattern on paper can end at the edge of the sheet. A flower painted on a jar has to meet the next flower around the curve. In Kiln Margin’s illustrated study, the largest flowers occupy the belly and the smallest sit where the shoulder narrows.\n\nA thin band interrupts the repeat at the lid. This makes the lid read as a separate part of the object even when the flowers bring the whole surface together.",
    pieces: ["blue-flower-jar", "ceramic-ring-study"],
    image: photo(
      "makers/img-02-g16-ceramic-painter",
      "Fictional ceramic painter working on a blue-flowered jar",
      "नीले फूलों वाले पात्र पर काम करते काल्पनिक चित्रकार",
    ),
  },
  {
    slug: "space-between-impressions",
    title: "The space between impressions",
    maker: "ochre-repeat",
    craft: "block-print",
    subject: "process",
    format: "mixed",
    body: "Lift the block and the shape underneath is only half the pattern. The gap before the next impression can make the shapes look gathered or give each one room to read on its own. The blue block study illustrates that step without depicting the red cloth in the collection.\n\nOn the red cloth the repeats sit close enough to read as a field from across a room. The ochre panel leaves more cotton exposed and lets two narrow bands interrupt the repeat near the hem.",
    pieces: ["madder-repeat-cloth", "marigold-print-panel"],
    image: photo(
      "process/img-03-g21-wooden-block-impression",
      "Carved printing block next to blue impressions on pale cloth",
      "हल्के कपड़े पर नीली छापों के पास लकड़ी का नक्काशीदार ब्लॉक",
    ),
  },
  {
    slug: "a-latch-in-a-field-of-leaves",
    title: "A latch in a field of leaves",
    maker: "carved-grain",
    craft: "woodwork",
    subject: "piece",
    format: "article",
    body: "The little latch sits inside a plain border. Around it, the leaves cut into the wood turn in opposing directions, so that the eye moves outward instead of following a fixed line. The blank strip around the edge is narrow, but it gives the lattice a frame.\n\nCarved Grain’s bookends move in the other direction. They keep the carved face plain and concentrate the work on the silhouette, leaving the open grain to carry its own marks.",
    pieces: ["lattice-wood-box", "bookend-arch"],
    image: photo(
      "catalogue/img-04-g09-carved-wooden-box",
      "Leaf-patterned wooden box with a dark metal latch",
      "गहरी धातु की कुंडी और पत्ती के पैटर्न वाला लकड़ी का डिब्बा",
      400,
      400,
    ),
  },
  {
    slug: "keeping-the-hammer-marks",
    title: "Keeping the hammer marks",
    maker: "hammer-and-hollow",
    craft: "metalwork",
    subject: "craft",
    format: "mixed",
    body: "Run a light across the illustrated bowl and the wall breaks into dozens of small reflections. The rim stays nearly continuous. Together they show how much of a metal object can be read through reflected light alone.\n\nThe ripple tray works at a broader scale, using a few slow changes in height. The peacock holds a sharper line at its crest and feet. The three forms offer different ways to keep a brass surface legible without bringing it to a uniform shine.",
    pieces: ["hammered-brass-bowl", "brass-ripple-tray", "brass-peacock"],
    image: photo(
      "catalogue/img-04-g10-hammered-brass-bowl",
      "Light catching the individual hammer marks of a brass bowl",
      "पीतल के कटोरे पर हथौड़े की अलग-अलग छापों को उभारती रोशनी",
      400,
      400,
    ),
  },
  {
    slug: "indigo-at-the-edge",
    title: "Indigo at the edge",
    maker: "river-loom",
    craft: "textiles",
    subject: "craft",
    format: "mixed",
    body: "A strong edge can hold a cloth together visually even when the centre is almost bare. In the runner study, three indigo lines near each edge mark the length and leave most of the oatmeal ground open.\n\nBorder cloth concentrates its pattern across the width toward the fringe. On the wall study, large indigo shapes move into the middle. They are three different placements of the darkest thread, and each gives the cloth a different centre of gravity.",
    pieces: ["warp-stripe-runner", "border-cloth", "woven-wall-study"],
    image: photo(
      "catalogue/img-04-g08-indigo-woven-textile",
      "Indigo cloth with a patterned border and light fringe",
      "हल्की झालर और पैटर्न वाले बॉर्डर का नीला कपड़ा",
    ),
  },
  {
    slug: "objects-in-a-quiet-room",
    title: "Objects in a quiet room",
    maker: "courtyard-clay",
    craft: "ceramics",
    subject: "piece",
    format: "gallery",
    body: "The sandstone gallery is a staged concept. Plinth height, daylight and the gap between objects change the reading of a vessel without changing a line of the vessel itself. The first image places a narrow neck in front of a bright wall. The second gives the room a wider view and lets the surrounding shade define the pieces.\n\nUse the gallery as a study in display. The related objects have their own illustrations and demo records.",
    pieces: [
      "round-shoulder-vessel",
      "ceramic-ring-study",
      "blue-flower-jar",
      "border-cloth",
    ],
    image: photo(
      "gallery/model-02-a06-sandstone-gallery",
      "Imagined sandstone gallery with ceramic vessels and indigo textile",
      "मिट्टी के पात्रों और नीले कपड़े वाली काल्पनिक बलुआ पत्थर की दीर्घा",
      960,
      540,
    ),
    extra: photo(
      "gallery/model-02-f06-sandstone-gallery",
      "Wide imagined sandstone gallery with spaced plinths, vessels and cloth",
      "अलग चौकियों, पात्रों और कपड़े वाली काल्पनिक बलुआ पत्थर की चौड़ी दीर्घा",
      1200,
      480,
    ),
  },
];

export const canonicalEditorial = {
  "clay-and-light": [
    "An illustrative account of testing the profile of a clay vessel.",
    "Start with the shadow under the shoulder. It tells you how abruptly the wall turns toward the foot. In this illustrated study, the lip flares just enough to hold a narrow line of light.\n\nThe Low clay bowl brings the same attention to a much shallower form. The Fluted planter interrupts the profile deliberately: each groove gives the light another edge to catch.",
  ],
  "two-lines-of-thread": [
    "A fictional workshop note on trying two orders of coloured thread.",
    "Indigo reads differently at the edge of cloth than it does in the centre. On the loom, a few dark threads can draw a firm line against a pale ground. Put the same dark threads among other dark ones and the line can almost disappear.\n\nBorder cloth gathers pattern toward the fringe. Woven wall study uses wide blocks of colour and leaves long stretches of pale ground between them.",
  ],
  "a-window-of-cloth": [
    "An illustrative community account of a tabletop textile study.",
    "An illustrated community note about cloth seen close to a window. Indigo and ochre look almost even in flat light. Near the edge of the table, the raised threads catch the afternoon light one by one.\n\nThe fictional contributor describes this as a tabletop study for looking at colour. It stays with the Paper Window story.",
  ],
} as const;

export const showcaseDetailPhotos = [
  {
    piece: "fluted-planter",
    photo: photo(
      "details/fluted-planter-flutes",
      "Detail of vertical terracotta flutes",
      "टेराकोटा के खाँचों का नज़दीकी दृश्य",
      570,
      570,
    ),
  },
  {
    piece: "woven-wall-study",
    photo: photo(
      "details/woven-wall-study-weave",
      "Detail of indigo and cream threads in the same woven study",
      "उसी बुनी कृति के नीले और क्रीम धागों का नज़दीकी दृश्य",
      560,
      560,
    ),
  },
  {
    piece: "round-shoulder-vessel",
    photo: photo(
      "details/round-shoulder-vessel-ridges",
      "Detail of wheel lines across the same terracotta vessel",
      "उसी टेराकोटा पात्र पर चाक की रेखाओं का नज़दीकी दृश्य",
      380,
      380,
    ),
  },
  {
    piece: "hammered-brass-bowl",
    photo: photo(
      "details/hammered-brass-bowl-surface",
      "Detail of hammer marks and reflections on the same bowl",
      "उसी कटोरे पर हथौड़े की छाप और प्रतिबिंब का नज़दीकी दृश्य",
      280,
      280,
    ),
  },
] as const;
