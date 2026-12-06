import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import type { PGlite } from "@electric-sql/pglite";
import { resetDemoPasswords } from "../scripts/demo-passwords.ts";
import {
  asActor,
  audit,
  migrate,
  openDatabase,
} from "../src/server/data/database.ts";
import {
  publicCatalogue,
  readMedia,
  workspaceRecords,
} from "../src/server/data/catalogue.ts";
import {
  digest,
  register,
  requestRecovery,
  resetPassword,
  secret,
  sessionActor,
  signIn,
  signOut,
} from "../src/server/data/identity.ts";
import { seed } from "../src/server/data/seed.ts";
import {
  issueReview,
  readReview,
  readReviewMedia,
  revokeReview,
  submitReview,
} from "../src/server/data/review.ts";
import { runDemoOperation } from "../src/server/data/adapters.ts";

const password = "karigar-fixture-only-29";
let db: PGlite;
before(async () => {
  db = await openDatabase("memory://");
  assert.equal((await seed(db, password)).length, 7);
});
after(async () => db?.close());

async function actor(alias: string) {
  const token = await signIn(db, alias + "@karigar.test", password);
  assert.ok(token);
  const session = await sessionActor(db, token);
  assert.ok(session);
  return session;
}

test("DAT-01/02 migrations and seed replay, integrity and four linked listing types", async () => {
  await migrate(db);
  assert.deepEqual(await seed(db, password), []);
  const result = await publicCatalogue(db);
  assert.deepEqual(
    new Set(result.listings.map((row) => row.type)),
    new Set(["store", "artisan", "made_for_you", "commission"]),
  );
  assert.deepEqual(
    new Set(result.makers.map((row) => row.region)),
    new Set(["Jaipur", "Prayagraj"]),
  );
  assert.ok(result.stories.every((row) => row.illustrative));
  assert.equal(
    result.stories.find((row) => row.slug === "a-window-of-cloth")
      ?.maker_confirmed,
    true,
  );
  assert.equal(
    result.makers.find((row) => row.slug === "paper-window")?.partner,
    false,
  );
  assert.ok(!result.listings.some((row) => row.maker_slug === "paper-window"));
  await assert.rejects(
    db.exec(
      "INSERT INTO karigar.demo_stock VALUES ('border-cloth','store',now(),true)",
    ),
    /foreign key/,
  );
  await assert.rejects(
    db.exec("UPDATE karigar.listing_versions SET terms='edited'"),
    /immutable/,
  );
});

test("DAT-03 registration, password sessions and recovery without external delivery", async () => {
  const email = "registration@karigar.test";
  const token = await register(db, {
    email: " REGISTRATION@KARIGAR.TEST ",
    password,
    name: "Fixture",
    mobile: "0000000000",
    locale: "hi",
  });
  assert.ok(token);
  const account = await sessionActor(db, token);
  assert.equal(account?.role, "buyer");
  assert.equal(await signIn(db, email, "incorrect"), null);
  assert.equal(await signIn(db, "0000000000", password), null);
  await requestRecovery(db, "unknown@karigar.test");
  await requestRecovery(db, email);
  const {
    rows: [message],
  } = await db.query<{ token: string }>(
    "SELECT token FROM karigar.demo_recovery_outbox",
  );
  assert.ok(message);
  const reset = await Promise.all([
    resetPassword(db, message.token, "replacement-password-A"),
    resetPassword(db, message.token, "replacement-password-A"),
  ]);
  assert.equal(reset.filter(Boolean).length, 1);
  assert.equal(await sessionActor(db, token), null);
  assert.equal(await signIn(db, email, password), null);
  const current = await signIn(db, email, "replacement-password-A");
  assert.ok(current);
  await signOut(db, current);
  assert.equal(await sessionActor(db, current), null);
});

test("Local operator reset preserves records and updates exactly the six demo sign-ins", async () => {
  const local = await openDatabase("memory://");
  try {
    const old = secret();
    const replacement = secret();
    await seed(local, old, { showcase: true });
    const buyer = "buyer@karigar.test";
    const previousSession = await signIn(local, buyer, old);
    assert.ok(previousSession);
    await requestRecovery(local, buyer);
    const {
      rows: [recovery],
    } = await local.query<{ token: string }>(
      "SELECT token FROM karigar.demo_recovery_outbox",
    );
    for (let i = 0; i < 8; i++) await signIn(local, buyer, "wrong");
    assert.equal(await signIn(local, buyer, old), null);

    const accounts = () =>
      local.query<{ email: string; role: string; password_hash: string }>(
        "SELECT * FROM karigar.accounts ORDER BY email",
      );
    const before = (await accounts()).rows;
    const assignments = await local.query("SELECT * FROM karigar.assignments");
    const makers = await local.query("SELECT * FROM karigar.makers");

    await assert.rejects(resetDemoPasswords(local, "short"), /12–128/);
    await local.exec(
      "UPDATE karigar.accounts SET disabled=true WHERE email='admin@karigar.test'",
    );
    await assert.rejects(
      resetDemoPasswords(local, replacement),
      /No passwords were changed/,
    );
    await local.exec(
      "UPDATE karigar.accounts SET disabled=false WHERE email='admin@karigar.test'",
    );
    assert.deepEqual((await accounts()).rows, before);

    assert.equal(await resetDemoPasswords(local, replacement), 6);
    assert.deepEqual(
      (await local.query("SELECT * FROM karigar.assignments")).rows,
      assignments.rows,
    );
    assert.deepEqual(
      (await local.query("SELECT * FROM karigar.makers")).rows,
      makers.rows,
    );
    assert.equal(await sessionActor(local, previousSession), null);
    assert.equal(await resetPassword(local, recovery.token, old), false);
    assert.equal(
      (await local.query("SELECT * FROM karigar.sessions")).rows.length,
      1,
    );
    assert.equal(
      (await local.query("SELECT * FROM karigar.demo_recovery_outbox")).rows
        .length,
      1,
    );

    const changed = [];
    for (const { password_hash, ...account } of (await accounts()).rows) {
      const { password_hash: prior, ...previous } = before.find(
        ({ email }) => email === account.email,
      )!;
      assert.deepEqual(account, previous);
      if (password_hash !== prior) changed.push({ ...account, password_hash });
    }
    assert.deepEqual(
      changed.map(({ email }) => email),
      [
        "admin@karigar.test",
        "artisan@karigar.test",
        buyer,
        "coordinator@karigar.test",
        "river-artisan@karigar.test",
        "river-coordinator@karigar.test",
      ],
    );
    assert.equal(
      new Set(changed.map(({ password_hash }) => password_hash)).size,
      6,
    );
    for (const { email, role } of changed) {
      const token = await signIn(local, email, replacement);
      assert.ok(token);
      assert.equal((await sessionActor(local, token))?.role, role);
      assert.equal(await signIn(local, email, old), null);
    }
    assert.ok(await signIn(local, "reader@karigar.test", old));
    assert.ok(await signIn(local, "kiln-margin@karigar.test", old));
    assert.equal(
      (
        await local.query(
          "SELECT * FROM karigar.audit_events WHERE action='password.reset_operator_demo'",
        )
      ).rows.length,
      6,
    );
  } finally {
    await local.close();
  }
});

test("DAT-05/06 role constraints and protected ownership/assignment policies", async () => {
  const buyer = await actor("buyer");
  const reader = await actor("reader");
  const artisan = await actor("artisan");
  const coordinator = await actor("coordinator");
  const admin = await actor("admin");
  assert.deepEqual(
    (await workspaceRecords(db, buyer)).map((row) => row.slug),
    ["a-window-of-cloth"],
  );
  assert.deepEqual(await workspaceRecords(db, reader), []);
  assert.deepEqual(
    (await workspaceRecords(db, artisan)).map((row) => row.slug),
    ["courtyard-clay"],
  );
  assert.deepEqual(
    (await workspaceRecords(db, coordinator)).map((row) => row.slug),
    ["courtyard-clay"],
  );
  assert.equal((await workspaceRecords(db, admin)).length, 3);
  assert.equal(
    (
      await asActor(db, null, (tx) =>
        tx.query("SELECT slug FROM karigar.makers"),
      )
    ).rows.length,
    0,
  );
  await assert.rejects(
    asActor(db, buyer.id, (tx) =>
      tx.query("UPDATE karigar.accounts SET role='admin' WHERE id=$1", [
        buyer.id,
      ]),
    ),
    /permission denied/,
  );
  await assert.rejects(
    db.query("UPDATE karigar.accounts SET role='admin' WHERE id=$1", [
      buyer.id,
    ]),
    /immutable/,
  );
  await assert.rejects(
    db.query("INSERT INTO karigar.assignments VALUES ($1,'river-loom')", [
      buyer.id,
    ]),
    /requires coordinator/,
  );
  await db.query(
    "DELETE FROM karigar.assignments WHERE coordinator_id=$1 AND maker_slug='courtyard-clay'",
    [coordinator.id],
  );
  assert.deepEqual(await workspaceRecords(db, coordinator), []);
  await db.query(
    "INSERT INTO karigar.assignments VALUES ($1,'courtyard-clay')",
    [coordinator.id],
  );
});

test("DAT-07/09 public projections and private attachment authorization", async () => {
  const json = JSON.stringify(await publicCatalogue(db));
  assert.doesNotMatch(
    json,
    /DEMO-PRIVATE|password_hash|payout_reference|contributor_id|account_id|private_contact_lead/,
  );
  const asset = await readMedia(db, null, "thread-study");
  assert.equal(asset?.mime, "image/png");
  assert.equal(
    Buffer.from(asset?.content ?? [])
      .subarray(1, 4)
      .toString(),
    "PNG",
  );
  const coordinator = await actor("coordinator");
  const buyer = await actor("buyer");
  assert.equal(await readMedia(db, null, "clay-reference"), null);
  assert.equal(await readMedia(db, buyer.id, "clay-reference"), null);
  assert.ok(await readMedia(db, coordinator.id, "clay-reference"));
  assert.equal(await readMedia(db, coordinator.id, "review-study"), null);
  await assert.rejects(
    asActor(db, coordinator.id, (tx) =>
      tx.query("SELECT * FROM karigar.maker_private"),
    ),
    /permission denied/,
  );
});

test("DAT-08 story review capability scopes media and requests and rejects revoked/expired tokens", async () => {
  const token = await issueReview(db, "a-window-of-cloth");
  assert.equal((await readReview(db, token))?.maker, "Paper Window");
  assert.ok(await readReviewMedia(db, token, "review-study"));
  assert.equal(await readReviewMedia(db, token, "clay-reference"), null);
  assert.equal(
    await submitReview(db, token, "removal", "Please remove this example."),
    true,
  );
  assert.equal(
    await submitReview(db, token, "approve", "Not a valid request."),
    false,
  );
  assert.equal(await revokeReview(db, token), true);
  assert.equal(await readReview(db, token), null);
  assert.equal(await submitReview(db, token, "correction", "Revoked."), false);
  const expired = await issueReview(db, "a-window-of-cloth");
  await db.query(
    "UPDATE karigar.story_review_tokens SET expires_at=now()-interval '1 minute' WHERE digest=$1",
    [digest(expired)],
  );
  assert.equal(await readReview(db, expired), null);
  assert.equal(await readReviewMedia(db, expired, "review-study"), null);
  await assert.rejects(issueReview(db, "clay-and-light"), /story-only/);
});

test("DAT-10 demo adapters produce deterministic success and failure outcomes", async () => {
  const source = { from: "hi", to: "en", text: "मैं नमूना देखना चाहूँगा।" };
  for (const service of [
    "payment",
    "telephone",
    "translation",
    "notification",
    "fulfilment",
    "payout",
    "shipping",
    "storage",
  ] as const) {
    const success = await runDemoOperation(db, service, "success", {
      reference: "fixture",
      scenario: "success",
      source,
    });
    const failure = await runDemoOperation(db, service, "failure", {
      reference: "fixture",
      scenario: "failure",
      source,
    });
    assert.equal(success.mode, "DEMO");
    assert.equal(failure.mode, "DEMO");
    assert.notEqual(success.outcome, failure.outcome);
  }
  const unknown = await runDemoOperation(db, "translation", "numbers", {
    reference: "brief",
    scenario: "success",
    source: { ...source, text: "2 मीटर या 20 मीटर" },
  });
  assert.deepEqual(unknown.translation, {
    original: "2 मीटर या 20 मीटर",
    from: "hi",
    to: "en",
    translated: null,
    requiresReview: true,
  });
});

test("DAT-11 audit rows are append-only and successful idempotent operations leave one event", async () => {
  const input = { reference: "checkout", scenario: "success" } as const;
  const results = await Promise.all([
    runDemoOperation(db, "payment", "same-key", input),
    runDemoOperation(db, "payment", "same-key", input),
  ]);
  assert.deepEqual(results[0], results[1]);
  const events = await db.query(
    "SELECT id FROM karigar.audit_events WHERE action='demo.payment' AND target_id='same-key'",
  );
  assert.equal(events.rows.length, 1);
  await assert.rejects(
    runDemoOperation(db, "payment", "same-key", {
      ...input,
      scenario: "failure",
    }),
    /different input/,
  );
  await assert.rejects(
    db.exec("DELETE FROM karigar.audit_events"),
    /immutable/,
  );
  await assert.rejects(
    db.transaction(async (tx) => {
      await audit(tx, null, "demo.rollback", "rollback");
      throw new Error("rollback");
    }),
    /rollback/,
  );
  assert.equal(
    (
      await db.query(
        "SELECT id FROM karigar.audit_events WHERE action='demo.rollback'",
      )
    ).rows.length,
    0,
  );
});
