import { loadEnvFile } from "node:process";
import { openDatabase } from "../src/server/data/database.ts";
import { normalizedEmail, secret } from "../src/server/data/identity.ts";
import { issueReview, revokeReview } from "../src/server/data/review.ts";
import { seed } from "../src/server/data/seed.ts";

try {
  loadEnvFile(".env.local");
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
}

async function main() {
  const [, , command, input, token] = process.argv;
  const db = await openDatabase();
  try {
    switch (command) {
      case "migrate":
        console.log("PostgreSQL migrations applied.");
        break;
      case "seed": {
        const password = process.env.KARIGAR_DEMO_PASSWORD || secret();
        const created = await seed(db, password, {
          showcase: input !== "--canonical",
        });
        console.log("DEMO fixtures loaded.");
        if (created.length) {
          console.log("New accounts:", created.join(", "));
          if (!process.env.KARIGAR_DEMO_PASSWORD)
            console.log("Generated password for new accounts:", password);
        }
        break;
      }
      case "inbox": {
        const email = normalizedEmail(input ?? "");
        if (!email) throw new Error("Supply the local account email.");
        const result = await db.query<{ token: string }>(
          `
          SELECT o.token FROM karigar.demo_recovery_outbox o JOIN karigar.recovery_tokens t USING (digest)
          JOIN karigar.accounts a ON a.id=t.account_id
          WHERE a.email=$1 AND t.expires_at>now() AND t.consumed_at IS NULL AND NOT a.disabled`,
          [email],
        );
        console.log(
          result.rows[0]
            ? "DEMO reset path: /recover/" + result.rows[0].token
            : "No pending local recovery link.",
        );
        break;
      }
      case "review":
        if (input === "revoke") {
          console.log(
            (await revokeReview(db, token ?? ""))
              ? "Demo review revoked."
              : "No active demo review matched.",
          );
        } else {
          console.log(
            "DEMO private review path: /story-review/" +
              (await issueReview(db, input ?? "")),
          );
        }
        break;
      default:
        throw new Error("Use migrate, seed, inbox or review.");
    }
  } finally {
    await db.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
