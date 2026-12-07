import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { placementModel, placementModels } from "../src/lib/artwork-ar.ts";
import { openDatabase } from "../src/server/data/database.ts";
import { publicCatalogue } from "../src/server/data/catalogue.ts";
import { seed } from "../src/server/data/seed.ts";
import {
  communicationProviderSettings,
  openAICommunication,
} from "../src/server/data/inference-provider.ts";
import {
  beginPurchase,
  purchaseOffer,
  reviewedQuote,
  reviewKey,
} from "../src/server/data/commerce.ts";
import {
  orderConversation,
  processConsentedMessage,
  sendOrderMessage,
} from "../src/server/data/order-communication.ts";
import {
  refreshSearchIndex,
  searchCorpus,
  semanticConfig,
  semanticRanks,
} from "../src/server/data/semantic-discovery.ts";
import { createHmac, randomUUID } from "node:crypto";
import { orderMessageAction } from "../src/server/data/order-communication.ts";
import { conversationExamples } from "../src/lib/message-language.ts";
import { telephoneSandbox } from "../src/server/data/phone-sandbox.ts";

test("AR exports in metres, rest on the floor and reject mismatched approved sizes", async () => {
  assert.equal(
    placementModel("fluted-planter", "Large · 19 × 22 cm", true),
    undefined,
  );
  assert.equal(
    placementModel("fluted-planter", "Large · 19 × 22 cm"),
    "fluted-planter-large",
  );
  assert.equal(placementModel("low-clay-bowl", "17 × 5 cm"), undefined);
  for (const [name, { diameter, height }] of Object.entries(placementModels)) {
    const path = "public/assets/models/ar/" + name;
    const glb = await readFile(path + ".glb");
    assert.equal(glb.subarray(0, 4).toString(), "glTF");
    assert.equal(glb.readUInt32LE(4), 2);
    assert.equal(glb.readUInt32LE(8), glb.length);
    const metadata = JSON.parse(
      glb.subarray(20, 20 + glb.readUInt32LE(12)).toString(),
    );
    const { min, max, count } =
      metadata.accessors[metadata.meshes[0].primitives[0].attributes.POSITION];
    assert.ok(Math.abs(min[1]) < 1e-6);
    assert.ok(Math.abs(max[1] - height / 100) < 1e-6);
    assert.ok(
      Math.abs(Math.max(max[0] - min[0], max[2] - min[2]) - diameter / 100) <
        1e-6,
    );
    assert.ok(count < 12000);
    const usdz = await readFile(path + ".usdz");
    assert.equal(usdz.readUInt32LE(0), 0x04034b50);
    assert.ok(usdz.includes(Buffer.from("metersPerUnit = 1")));
    assert.ok(usdz.includes(Buffer.from('upAxis = "Y"')));
  }
});

test("provider contract and persistence require author consent, with protected audio and consequential wording", async () => {
  assert.equal(communicationProviderSettings({}), null);
  assert.throws(() =>
    communicationProviderSettings({ KARIGAR_COMMUNICATION_BACKEND: "openai" }),
  );
  const db = await openDatabase("memory://");
  try {
    await seed(db, "isolated-advanced-fixture-only");
    const { rows } = await db.query<{ id: string; email: string }>(
      "SELECT id,email FROM karigar.accounts",
    );
    const id = (alias: string) =>
      rows.find(({ email }) => email === alias + "@karigar.test")!.id;
    const buyer = id("buyer"),
      maker = id("river-artisan"),
      coordinator = id("river-coordinator");
    const offer = await purchaseOffer(db, "border-cloth");
    assert.ok(offer);
    const quote = reviewedQuote(offer.item, {});
    assert.ok(quote);
    const order = (
      await beginPurchase(
        db,
        buyer,
        "border-cloth",
        randomUUID(),
        {},
        reviewKey(quote),
      )
    ).order;
    assert.ok(order);
    const input = "The muted edge is easier to see under the window.";
    const note = "खिड़की के पास हल्का किनारा आसानी से दिखता है।";
    assert.equal(await sendOrderMessage(db, buyer, order, input), true);
    const original = (await orderConversation(db, buyer, order))!.messages[0];
    const settings = communicationProviderSettings({
      KARIGAR_COMMUNICATION_BACKEND: "openai",
      KARIGAR_APPROVED_MESSAGE_PROCESSOR: "openai",
      KARIGAR_OPENAI_API_KEY: "mock-test-key",
    });
    assert.ok(settings);
    let calls = 0;
    const provider = openAICommunication(settings, async (url, init) => {
      calls++;
      assert.ok(String(url).startsWith("https://api.openai.com/v1/"));
      assert.equal(init?.redirect, "error");
      if (String(url).endsWith("/transcriptions")) {
        assert.ok(init?.body instanceof FormData);
        return Response.json({ text: "Can we agree on 700 rupees?" });
      }
      return Response.json({
        choices: [
          {
            finish_reason: "stop",
            message: {
              content: JSON.stringify({
                source: "en",
                rendered: note,
                review: false,
              }),
            },
          },
        ],
      });
    });
    assert.equal(
      await processConsentedMessage(
        db,
        buyer,
        order,
        original.id,
        false,
        provider,
      ),
      false,
    );
    assert.equal(
      await processConsentedMessage(
        db,
        maker,
        order,
        original.id,
        true,
        provider,
      ),
      false,
    );
    assert.equal(
      await processConsentedMessage(
        db,
        coordinator,
        order,
        original.id,
        true,
        provider,
      ),
      false,
    );
    assert.equal(calls, 0);
    assert.equal(
      await processConsentedMessage(
        db,
        buyer,
        order,
        original.id,
        true,
        provider,
      ),
      true,
    );
    const visible = (await orderConversation(db, maker, order))!.messages[0];
    assert.equal(visible.body, input);
    assert.equal(visible.rendered, note);
    assert.equal(visible.inference, "finished");
    const audio = {
      mime: "audio/wav",
      bytes: Buffer.from("RIFF0000WAVEpaired fixture", "latin1"),
    };
    assert.equal(await sendOrderMessage(db, buyer, order, "", audio), true);
    const idAudio = (await orderConversation(db, buyer, order))!.messages.at(
      -1,
    )!.id;
    assert.equal(
      await processConsentedMessage(db, buyer, order, idAudio, true, provider),
      true,
    );
    const transcript = (await orderConversation(db, maker, order))!.messages.at(
      -1,
    )!.transcript;
    assert.deepEqual(transcript, {
      language: "en",
      original: "Can we agree on 700 rupees?",
      rendered: null,
      held: true,
    });
    const broken = openAICommunication(settings, async () =>
      Response.json({
        choices: [
          { finish_reason: "stop", message: { content: '"unexpected"' } },
        ],
      }),
    );
    assert.equal(
      await processConsentedMessage(
        db,
        buyer,
        order,
        original.id,
        true,
        broken,
      ),
      true,
    );
    assert.equal(
      (await orderConversation(db, maker, order))!.messages[0].inference,
      "failed",
    );
    assert.equal(
      (await orderConversation(db, maker, order))!.messages[0].rendered,
      note,
    );
    assert.equal(
      (
        await db.query<{ state: string }>(
          "SELECT state FROM karigar.orders WHERE id=$1",
          [order],
        )
      ).rows[0].state,
      "pending",
    );

    assert.equal(
      await sendOrderMessage(db, buyer, order, conversationExamples[0].en),
      true,
    );
    const relayed = (await orderConversation(db, buyer, order))!.messages.at(
      -1,
    )!.id;
    assert.equal(
      await orderMessageAction(db, buyer, order, relayed, "relay", "success"),
      true,
    );
    const job = (
      await db.query<{ id: string }>(
        "SELECT id FROM karigar.order_call_jobs WHERE message_id=$1",
        [relayed],
      )
    ).rows[0].id;
    const sandboxSecret = "isolated-test-fixture-sandbox-signing-key";
    const now = Date.now();
    const sandbox = telephoneSandbox(db, sandboxSecret, () => now);
    const send = async (
      event: string,
      state: string,
      at = now,
      key = sandboxSecret,
    ) => {
      const body = JSON.stringify({ event, job, state });
      const time = String(at);
      return sandbox.receive(
        body,
        time,
        createHmac("sha256", key)
          .update(time + "." + body)
          .digest("hex"),
      );
    };
    assert.equal(
      await send("fixture-ring-event", "ringing", now, "wrong-secret"),
      "forbidden",
    );
    assert.equal(
      await send("fixture-ring-event", "ringing", now - 301000),
      "forbidden",
    );
    assert.equal(await send("fixture-wrong-order", "completed"), "conflict");
    assert.equal(await send("fixture-ring-event", "ringing"), "accepted");
    assert.equal(await send("fixture-ring-event", "ringing"), "duplicate");
    assert.equal(await send("fixture-ring-event", "answered"), "conflict");
    assert.equal(await send("fixture-answer-event", "answered"), "accepted");
    assert.equal(await send("fixture-complete-event", "completed"), "accepted");
    const final = (await orderConversation(db, buyer, order))!.messages.at(-1)!;
    assert.equal(final.id, relayed);
    assert.equal(final.relays[0].delivery, "completed");
    assert.equal(final.relays[0].state, "queued");
  } finally {
    await db.close();
  }
});

test("public semantic index filters stale records and ignores private content", async () => {
  assert.throws(() =>
    semanticConfig({
      KARIGAR_SEMANTIC_MODE: "local",
      KARIGAR_EMBEDDING_ORIGIN: "http://192.168.1.5:9999",
    }),
  );
  const config = semanticConfig({ KARIGAR_SEMANTIC_MODE: "local" })!;
  const db = await openDatabase("memory://");
  try {
    await seed(db, "isolated-advanced-fixture-only");
    const corpus = searchCorpus(await publicCatalogue(db));
    assert.ok(corpus.some(({ path }) => path === "/shop/low-clay-bowl"));
    assert.ok(
      corpus.every(
        ({ path, content }) =>
          !/a-window-of-cloth|@karigar\.test/i.test(path + " " + content),
      ),
    );
    const mock: typeof fetch = async (url, init) => {
      assert.equal(url, "http://127.0.0.1:8893/v1/embeddings");
      const { input } = JSON.parse(String(init?.body)) as { input: string[] };
      assert.ok(input.every((value) => /^(query|passage): /.test(value)));
      return Response.json({
        model: config.model,
        data: input.map((_, index) => ({
          index,
          embedding: new Array(16).fill(1),
        })),
      });
    };
    assert.equal(
      (await refreshSearchIndex(db, false, config, mock)).updated,
      corpus.length,
    );
    assert.equal(
      (await refreshSearchIndex(db, false, config, mock)).updated,
      0,
    );
    await db.query(
      "UPDATE karigar.listings SET published=false WHERE slug='low-clay-bowl'",
    );
    const refreshed = await publicCatalogue(db);
    const result = await semanticRanks(
      db,
      refreshed,
      "earthen bowl",
      config,
      mock,
    );
    assert.ok(result && !result.has("/shop/low-clay-bowl"));
    assert.equal(
      await semanticRanks(
        db,
        refreshed,
        "earthen bowl",
        config,
        async () => new Response(null, { status: 503 }),
      ),
      null,
    );
    await refreshSearchIndex(db, false, config, mock);
    assert.equal(
      (
        await db.query(
          "SELECT 1 FROM karigar.public_search_embeddings WHERE path='/shop/low-clay-bowl'",
        )
      ).rows.length,
      0,
    );
  } finally {
    await db.close();
  }
});
