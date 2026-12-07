import { createHmac, timingSafeEqual } from "node:crypto";
import type { PGlite } from "@electric-sql/pglite";
import { uuid } from "./operations.ts";
import { audit } from "./database.ts";

const nextStates = {
  queued: ["ringing", "missed", "failed"],
  ringing: ["answered", "missed", "failed"],
  answered: ["completed", "failed"],
  completed: [],
  missed: [],
  failed: [],
} as const;
type State = keyof typeof nextStates;
type Callback = { event: string; job: string; state: Exclude<State, "queued"> };

export interface TelephoneSandbox {
  receive(
    body: string,
    timestamp: string,
    signature: string,
  ): Promise<"accepted" | "duplicate" | "forbidden" | "invalid" | "conflict">;
}

export function telephoneSandbox(
  db: PGlite,
  secret: string,
  clock = Date.now,
): TelephoneSandbox {
  if (secret.length < 32)
    throw new Error(
      "Phone sandbox callback signing requires at least 32 characters.",
    );
  return {
    async receive(body, timestamp, signature) {
      if (
        body.length > 1000 ||
        !/^\d{13}$/.test(timestamp) ||
        !/^[0-9a-f]{64}$/i.test(signature) ||
        Math.abs(clock() - Number(timestamp)) > 300_000
      )
        return "forbidden";
      const digest = createHmac("sha256", secret)
        .update(timestamp + "." + body)
        .digest();
      if (!timingSafeEqual(digest, Buffer.from(signature, "hex")))
        return "forbidden";
      const callback = (() => {
        try {
          return JSON.parse(body) as Partial<Callback> | null;
        } catch {
          return null;
        }
      })();
      if (
        !callback ||
        typeof callback.event !== "string" ||
        !/^[\w-]{12,100}$/.test(callback.event) ||
        typeof callback.job !== "string" ||
        !uuid.test(callback.job) ||
        !callback.state ||
        !Object.hasOwn(nextStates, callback.state) ||
        Object.keys(callback).length !== 3
      )
        return "invalid";
      const { job, event, state } = callback;
      return db.transaction(async (tx) => {
        const row = (
          await tx.query<{
            state: State;
            message_id: string;
            attempt: number;
            order_id: string;
          }>(
            `SELECT j.state,j.message_id::text,j.attempt,m.order_id
          FROM karigar.order_call_jobs j JOIN karigar.order_messages m ON m.id=j.message_id WHERE j.id=$1`,
            [job],
          )
        ).rows[0];
        if (!row) return "conflict";
        // Match the order lock used by the participant's simulation actions.
        await tx.query("SELECT id FROM karigar.orders WHERE id=$1 FOR UPDATE", [
          row.order_id,
        ]);
        const prior = (
          await tx.query<{ job_id: string; state: State }>(
            "SELECT job_id,state FROM karigar.order_call_callbacks WHERE event_id=$1",
            [event],
          )
        ).rows[0];
        if (prior)
          return prior.job_id === job && prior.state === state
            ? "duplicate"
            : "conflict";
        const current = (
          await tx.query<{ state: State }>(
            "SELECT state FROM karigar.order_call_jobs WHERE id=$1 FOR UPDATE",
            [job],
          )
        ).rows[0]?.state;
        if (
          !current ||
          !(nextStates[current] as readonly string[]).includes(state)
        )
          return "conflict";
        const inserted = await tx.query(
          `INSERT INTO karigar.order_call_callbacks(event_id,job_id,state)
          VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING event_id`,
          [event, job, state],
        );
        if (!inserted.rows.length) return "conflict";
        await tx.query(
          "UPDATE karigar.order_call_jobs SET state=$2,updated_at=now() WHERE id=$1",
          [job, state],
        );
        if (state === "missed" || state === "failed")
          await tx.query(
            "UPDATE karigar.order_voice_relay SET state='missed' WHERE message_id=$1 AND attempt=$2 AND state='queued'",
            [row.message_id, row.attempt],
          );
        await audit(tx, null, "sandbox.phone." + state, job);
        return "accepted";
      });
    },
  };
}
