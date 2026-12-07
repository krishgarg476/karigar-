import { createHash } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { staffCollections } from "../../lib/collections.ts";
import { nameIn } from "../../lib/discovery.ts";
import { publicCatalogue } from "./catalogue.ts";

type Catalogue = Awaited<ReturnType<typeof publicCatalogue>>;
type Entry = { path: string; content: string; fingerprint: string };
type Environment = Readonly<Record<string, string | undefined>>;
const modelId = /^[A-Za-z0-9_.:/-]{1,120}$/;

export function semanticConfig(env: Environment = process.env) {
  if (env.KARIGAR_SEMANTIC_MODE !== "local") return null;
  const origin = new URL(
    env.KARIGAR_EMBEDDING_ORIGIN ?? "http://127.0.0.1:8893",
  );
  if (
    origin.protocol !== "http:" ||
    !["127.0.0.1", "[::1]"].includes(origin.hostname) ||
    origin.username ||
    origin.password ||
    origin.pathname !== "/" ||
    origin.search ||
    origin.hash
  )
    throw new Error(
      "KARIGAR_EMBEDDING_ORIGIN must be an HTTP loopback origin.",
    );
  const model = env.KARIGAR_EMBEDDING_MODEL ?? "intfloat/multilingual-e5-small";
  if (!modelId.test(model))
    throw new Error("Invalid embedding model identifier.");
  return { origin: origin.origin, model };
}

export function searchCorpus(catalogue: Catalogue): Entry[] {
  const entries: Entry[] = [];
  function add(path: string, ...fields: (string | null | undefined)[]) {
    const content = [
      ...new Set(
        fields.flatMap((field) => (field ? [field, nameIn("hi", field)] : [])),
      ),
    ]
      .join(". ")
      .slice(0, 2200);
    const fingerprint = createHash("sha256").update(content).digest("hex");
    entries.push({ path, content, fingerprint });
  }
  for (const item of catalogue.listings) {
    const craft = catalogue.crafts.find(
      (field) => field.slug === item.craft_slug,
    );
    const region = catalogue.regions.find(
      (field) => field.slug === item.region_slug,
    );
    add(
      "/shop/" + item.slug,
      item.title,
      item.summary,
      item.material,
      item.maker,
      craft?.name,
      region?.name,
      item.type === "made_for_you"
        ? "Made to order. Customisable artwork with maker-approved options."
        : item.type === "commission"
          ? "Bespoke commission, request a unique design"
          : null,
    );
  }
  for (const maker of catalogue.makers)
    add(
      "/makers/" + maker.slug,
      maker.name,
      maker.biography,
      maker.region,
      ...catalogue.crafts
        .filter((craft) => maker.crafts.includes(craft.slug))
        .map(({ name }) => name),
    );
  for (const story of catalogue.stories) {
    if (story.origin === "karigar" && story.illustrative)
      add("/explore/" + story.slug, story.title, story.body, story.subject);
  }
  for (const craft of catalogue.crafts)
    add(
      "/shop?craft=" + encodeURIComponent(craft.slug),
      craft.name,
      craft.summary,
    );
  for (const collection of staffCollections)
    add(
      "/shop?collection=" + encodeURIComponent(collection.id),
      ...collection.label,
      ...collection.description,
    );
  return entries;
}

function vector(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length >= 16 &&
    value.length <= 3072 &&
    value.every((val) => Number.isFinite(val) && Math.abs(val) <= 10000) &&
    value.some((val) => val !== 0)
  );
}

export async function embed(
  config: NonNullable<ReturnType<typeof semanticConfig>>,
  input: string[],
  kind: "query" | "passage",
  transport: typeof fetch = fetch,
) {
  const response = await transport(config.origin + "/v1/embeddings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    redirect: "error",
    signal: AbortSignal.timeout(kind === "query" ? 2300 : 45_000),
    body: JSON.stringify({
      model: config.model,
      input: input.map((item) => `${kind}: ${item}`),
      encoding_format: "float",
    }),
  });
  if (!response.ok)
    throw new Error("The embedding service did not return an embedding.");
  const { model, data } = (await response.json()) as {
    model?: string;
    data?: { index: number; embedding: unknown }[];
  };
  if (
    model !== config.model ||
    !Array.isArray(data) ||
    data.length !== input.length
  )
    throw new Error(
      "The embedding service responded with an unexpected model or result count.",
    );
  const result = [...data]
    .sort((a, b) => a.index - b.index)
    .map(({ index, embedding }, position) => {
      if (index !== position || !vector(embedding))
        throw new Error("The embedding service returned an invalid vector.");
      const norm = Math.hypot(...embedding);
      return embedding.map((val) => val / norm);
    });
  if (result.some((item) => item.length !== result[0].length))
    throw new Error("Embedding dimensions differ within one response.");
  return result;
}

export async function refreshSearchIndex(
  db: PGlite,
  rebuild = false,
  config = semanticConfig(),
  transport: typeof fetch = fetch,
) {
  if (!config)
    throw new Error("Enable the local embedding server before indexing.");
  const corpus = searchCorpus(await publicCatalogue(db));
  const existing = await db.query<{ path: string; fingerprint: string }>(
    "SELECT path,fingerprint FROM karigar.public_search_embeddings WHERE model=$1",
    [config.model],
  );
  const indexed = new Map(
    existing.rows.map(({ path, fingerprint }) => [path, fingerprint]),
  );
  const changed = corpus.filter(
    ({ path, fingerprint }) => rebuild || indexed.get(path) !== fingerprint,
  );
  const generated: number[][] = [];
  for (let i = 0; i < changed.length; i += 8)
    generated.push(
      ...(await embed(
        config,
        changed.slice(i, i + 8).map(({ content }) => content),
        "passage",
        transport,
      )),
    );
  await db.transaction(async (tx) => {
    await tx.query(
      "DELETE FROM karigar.public_search_embeddings WHERE model=$1 AND NOT(path=ANY($2::text[]))",
      [config.model, corpus.map(({ path }) => path)],
    );
    for (const [{ path, fingerprint }, index] of changed.map(
      (entry, index) => [entry, index] as const,
    )) {
      await tx.query(
        `INSERT INTO karigar.public_search_embeddings(path,model,fingerprint,vector) VALUES ($1,$2,$3,$4)
        ON CONFLICT(path,model) DO UPDATE SET fingerprint=excluded.fingerprint,vector=excluded.vector,indexed_at=now()`,
        [path, config.model, fingerprint, generated[index]],
      );
    }
  });
  return { total: corpus.length, updated: changed.length, model: config.model };
}

let pending = 0;
export async function semanticRanks(
  db: PGlite,
  catalogue: Catalogue,
  query: string,
  config = semanticConfig(),
  transport: typeof fetch = fetch,
) {
  if (!config || !query.trim() || query.length > 120 || pending >= 3)
    return null;
  const allowed = new Map(
    searchCorpus(catalogue).map(({ path, fingerprint }) => [path, fingerprint]),
  );
  const rows = (
    await db.query<{ path: string; fingerprint: string; vector: number[] }>(
      "SELECT path,fingerprint,vector FROM karigar.public_search_embeddings WHERE model=$1 LIMIT 1500",
      [config.model],
    )
  ).rows.filter((row) => allowed.get(row.path) === row.fingerprint);
  if (!rows.length || pending >= 3) return null;
  pending++;
  try {
    const [needle] = await embed(config, [query], "query", transport);
    const ranked = rows
      .filter(({ vector }) => vector.length === needle.length)
      .map((row) => ({
        path: row.path,
        score: row.vector.reduce((sum, val, i) => sum + val * needle[i], 0),
      }))
      .sort((a, b) => b.score - a.score || a.path.localeCompare(b.path));
    return ranked.length
      ? new Map(ranked.map(({ path }, rank) => [path, rank]))
      : null;
  } catch {
    return null;
  } finally {
    pending--;
  }
}
