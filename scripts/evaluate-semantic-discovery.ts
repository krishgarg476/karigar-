import { openDatabase } from "../src/server/data/database.ts";
import { publicCatalogue } from "../src/server/data/catalogue.ts";
import {
  searchCorpus,
  semanticRanks,
} from "../src/server/data/semantic-discovery.ts";
import { matches } from "../src/lib/discovery.ts";

type Metrics = { reciprocalRank: number; precisionAt3: number };

const queries = [
  [
    "Handmade blue ceramics for my living room",
    [
      "/shop/blue-earth-vase",
      "/shop/blue-run-glaze-vessel",
      "/shop/flower-cut-vessel",
    ],
  ],
  [
    "A traditional textile in indigo and cream",
    [
      "/shop/border-cloth",
      "/shop/indigo-block-panel",
      "/shop/warp-stripe-runner",
      "/shop?collection=thread-texture",
    ],
  ],
  ["An affordable handmade planter", ["/shop/fluted-planter"]],
  [
    "Artwork that can be customized",
    [
      "/shop/fluted-planter",
      "/shop?collection=made-for-you",
      "/shop?collection=commissions",
    ],
  ],
  [
    "Stories about clay and pottery",
    [
      "/explore/clay-and-light",
      "/explore/hands-on-the-wheel",
      "/shop?craft=ceramics",
      "/shop?collection=earth-form",
    ],
  ],
  [
    "Mitti ke handmade bartan",
    [
      "/shop/low-clay-bowl",
      "/shop/round-shoulder-vessel",
      "/shop?craft=ceramics",
      "/shop?collection=earth-form",
    ],
  ],
  [
    "Ghar ke liye neele rang ka handmade decor",
    [
      "/shop/blue-earth-vase",
      "/shop/blue-run-glaze-vessel",
      "/shop/flower-cut-vessel",
      "/shop/indigo-block-panel",
    ],
  ],
  [
    "नील के रंग वाला बुना हुआ कपड़ा",
    [
      "/shop/border-cloth",
      "/shop/warp-stripe-runner",
      "/shop?collection=thread-texture",
    ],
  ],
  [
    "নীল রঙের মাটির পাত্র",
    [
      "/shop/blue-earth-vase",
      "/shop/blue-run-glaze-vessel",
      "/shop/flower-cut-vessel",
    ],
  ],
] as const;

const db = await openDatabase();
try {
  const catalogue = await publicCatalogue(db);
  const corpus = searchCorpus(catalogue);
  const paths = new Set(corpus.map(({ path }) => path));
  const report: {
    query: string;
    keyword: Metrics;
    hybrid: Metrics;
    firstThree: string[];
  }[] = [];
  for (const [query, expected] of queries) {
    const relevant = new Set<string>(
      expected.filter((path) => paths.has(path)),
    );
    if (!relevant.size)
      throw new Error(`No evaluation targets indexed for ${query}`);
    const ranks = await semanticRanks(db, catalogue, query);
    if (!ranks)
      throw new Error(
        "The local model and published search index must be ready.",
      );
    const keyword = corpus
      .filter(({ content }) => matches(query, content))
      .map(({ path }) => path);
    const hybrid = [...new Set([...keyword, ...ranks.keys()])];
    const measure = (results: string[]) => {
      const first = results.findIndex((path) => relevant.has(path));
      return {
        reciprocalRank: first < 0 ? 0 : 1 / (first + 1),
        precisionAt3:
          results.slice(0, 3).filter((path) => relevant.has(path)).length / 3,
      };
    };
    report.push({
      query,
      keyword: measure(keyword),
      hybrid: measure(hybrid),
      firstThree: hybrid.slice(0, 3),
    });
  }
  const average = (
    mode: "keyword" | "hybrid",
    metric: "reciprocalRank" | "precisionAt3",
  ) => report.reduce((sum, row) => sum + row[mode][metric], 0) / report.length;
  console.log(
    JSON.stringify(
      {
        cases: report.length,
        keywordMRR: average("keyword", "reciprocalRank"),
        hybridMRR: average("hybrid", "reciprocalRank"),
        keywordP3: average("keyword", "precisionAt3"),
        hybridP3: average("hybrid", "precisionAt3"),
        results: report,
      },
      null,
      2,
    ),
  );
} finally {
  await db.close();
}
