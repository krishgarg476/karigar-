import type { Database, DatabaseTransaction } from "./database.ts";
import { audit, requireDemo } from "./database.ts";
import { digest } from "./identity.ts";
import { commissionTranslations } from "../../lib/commission.ts";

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
  amountMinor?: number;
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
  db: Database,
  operation: Operation,
  requestKey: string,
  input: Input,
) {
  return db.transaction((tx) =>
    recordDemoOperation(tx, operation, requestKey, input),
  );
}

export async function recordDemoOperation(
  tx: DatabaseTransaction,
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
    JSON.stringify(
      input.amountMinor === undefined
        ? [input.reference, input.scenario, source]
        : [input.reference, input.scenario, source, input.amountMinor],
    ),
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
    const commissionFixture = commissionTranslations.find(
      (entry) =>
        entry.original === source.text &&
        entry.from === source.from &&
        entry.to === source.to,
    );
    const translated = knownFixture
      ? "I would like to see the sample."
      : source.from === source.to
        ? source.text
        : commissionFixture?.translated;
    const requiresReview =
      input.scenario === "failure" || translated === undefined;
    result.translation = {
      original: source.text,
      from: source.from,
      to: source.to,
      translated: requiresReview ? null : translated,
      requiresReview,
    };
    if (requiresReview) result.outcome = "needs_review";
  }
  {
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
  }
}
