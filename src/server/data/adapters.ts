import type { PGlite } from "@electric-sql/pglite";
import { audit, requireDemo } from "./database.ts";
import { digest } from "./identity.ts";

const outcomes = {
  payment: ["simulated_authorized", "declined"],
  payout: ["simulated_recorded", "failed"],
  telephone: ["simulated_reply_queued", "missed_call"],
  translation: ["simulated_translation", "needs_review"],
  notification: ["simulated_queued", "undeliverable"],
  fulfilment: ["simulated_checkpoint", "handoff_failed"],
  shipping: ["simulated_tracking", "delivery_failed"],
  storage: ["simulated_available", "asset_unavailable"],
} as const;

type Operation = keyof typeof outcomes;
type Input = {
  reference: string;
  scenario: "success" | "failure";
  source?: { text: string; from: string; to: string };
};
type Result = {
  mode: "DEMO";
  outcome: string;
  reference: string;
  translation?: {
    original: string;
    from: string;
    to: string;
    translated: string | null;
    requiresReview: boolean;
  };
};

export async function runDemoOperation(
  db: PGlite,
  operation: Operation,
  requestKey: string,
  input: Input,
) {
  requireDemo();
  if (
    !/^[\w:-]{1,120}$/.test(requestKey) ||
    !/^[\w:-]{1,120}$/.test(input.reference)
  )
    throw new Error("Invalid operation key");
  const source = input.source
    ? { text: input.source.text, from: input.source.from, to: input.source.to }
    : undefined;
  const fingerprint = digest(
    JSON.stringify([input.reference, input.scenario, source]),
  );
  const result: Result = {
    mode: "DEMO",
    reference: input.reference,
    outcome: outcomes[operation][input.scenario === "success" ? 0 : 1],
  };
  if (operation === "translation") {
    if (!source || source.text.length > 2000)
      throw new Error("Translation requires source text and languages");
    const knownFixture =
      source.from === "hi" &&
      source.to === "en" &&
      source.text === "मैं नमूना देखना चाहूँगा।";
    const requiresReview = input.scenario === "failure" || !knownFixture;
    result.translation = {
      original: source.text,
      from: source.from,
      to: source.to,
      translated: requiresReview ? null : "I would like to see the sample.",
      requiresReview,
    };
    if (requiresReview) result.outcome = "needs_review";
  }
  return db.transaction(async (tx) => {
    const inserted = await tx.query(
      `INSERT INTO karigar.demo_operations(operation,request_key,request_fingerprint,result)
      VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING request_key`,
      [operation, requestKey, fingerprint, JSON.stringify(result)],
    );
    if (inserted.rows.length) {
      await audit(tx, null, "demo." + operation, requestKey);
      return result;
    }
    const {
      rows: [prior],
    } = await tx.query<{ request_fingerprint: string; result: Result }>(
      `
      SELECT request_fingerprint,result FROM karigar.demo_operations WHERE operation=$1 AND request_key=$2`,
      [operation, requestKey],
    );
    if (prior.request_fingerprint !== fingerprint)
      throw new Error("Operation key already used for different input");
    return prior.result;
  });
}
