import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { PGlite } from "@electric-sql/pglite";
import {
  actOnOrder,
  beginPurchase,
  purchaseOffer,
  reviewedQuote,
  reviewKey,
  type State,
} from "../src/server/data/commerce.ts";
import {
  actOnCommission,
  commissionDetail,
  createCommission,
  type CommissionCommand,
} from "../src/server/data/commissions.ts";
import {
  register,
  sessionActor,
  signOut,
  type Actor,
} from "../src/server/data/identity.ts";
import { submitContribution } from "../src/server/data/journal.ts";
import {
  assignTask,
  attachFieldEvidence,
  fieldDetail,
  openHelp,
  updateCase,
  updateFieldwork,
} from "../src/server/data/operations.ts";
import { sendOrderMessage } from "../src/server/data/order-communication.ts";
import { seed } from "../src/server/data/seed.ts";
import { createCandidate } from "../src/server/data/workspace-queries.ts";
import { sampleBuyerMessage } from "../src/lib/commission.ts";
import type { Selection } from "../src/lib/commerce.ts";

function required<T>(value: T | null | undefined | false, context: string): T {
  if (!value) throw new Error("Showcase scenario failed · " + context);
  return value;
}

const orderNotes = [
  [
    "Could you share a photo of the rim?",
    "I can share a photo in daylight.",
    "Thank you. A side view would help me see the depth.",
  ],
  [
    "Could you show how the surface looks beside a window?",
    "Daylight shows the change between the raised edges and the flat surface.",
    "That helps me picture it on the shelf.",
  ],
  [
    "Will the soft finish look different in the shade?",
    "The quietest part of the finish is visible away from direct light.",
    "I will use the reviewed dimensions to check the space.",
  ],
  [
    "Could you point out where the pattern meets the edge?",
    "I can mark that area in a separate reference photo.",
    "Good idea. I’ll keep the reviewed options in the order record.",
  ],
  [
    "Is a close-up of the lower edge available?",
    "I can photograph it with a plain background.",
    "Please keep the photo in this conversation.",
  ],
] as const;

async function accounts(db: PGlite, password: string) {
  const buyers: Actor[] = [];
  for (const name of [
    "Window collector",
    "Quiet shelf",
    "Indigo room",
    "Low table",
    "Courtyard study",
    "Archive visitor",
    "Morning light",
    "Long wall",
    "Material library",
    "Reading corner",
    "Shelf study",
    "Soft border",
    "Gallery visitor",
    "Deep sill",
    "Plain linen",
  ]) {
    const email = `showcase-${String(buyers.length + 1).padStart(2, "0")}@karigar.test`;
    const token = required(
      await register(db, {
        email,
        password,
        name,
        mobile: "",
        locale: buyers.length % 5 === 0 ? "hi" : "en",
      }),
      email,
    );
    buyers.push(required(await sessionActor(db, token), email));
    await signOut(db, token);
  }
  return buyers;
}

async function exampleOrders(db: PGlite, buyers: Actor[]) {
  const orderRows: { order: string; buyer: string; maker: string }[] = [];
  const options = [
    "fluted-planter",
    "blue-run-glaze-vessel",
    "blue-earth-vase",
    "warp-stripe-runner",
    "brass-ripple-tray",
  ];
  const exact = [
    "hammered-brass-bowl",
    "blue-flower-jar",
    "lattice-wood-box",
    "brass-peacock",
  ];
  for (let index = 0; index < 32; index++) {
    const buyer = buyers[index % buyers.length].id;
    const item = required(
      await purchaseOffer(
        db,
        index < exact.length ? exact[index] : options[index % options.length],
      ),
      "order offer",
    ).item;
    let candidates: Selection[] = [{}];
    for (const group of item.rules?.groups ?? [])
      candidates = candidates.flatMap((picked) =>
        group.options.map((value) => ({ ...picked, [group.id]: value.id })),
      );
    const quoted = candidates
      .map((selected) => reviewedQuote(item, selected))
      .filter((quote) => quote !== null);
    const quote = required(quoted[index % quoted.length], "order quote");
    const order = required(
      (
        await beginPurchase(
          db,
          buyer,
          item.slug,
          randomUUID(),
          quote.specification?.selected ?? {},
          reviewKey(quote),
        )
      ).order,
      item.slug,
    );
    const maker = required(
      (
        await db.query<{ account_id: string }>(
          "SELECT account_id FROM karigar.makers WHERE slug=$1",
          [item.maker_slug],
        )
      ).rows[0]?.account_id,
      item.maker_slug,
    );
    orderRows.push({ order, buyer, maker: item.maker_slug });
    for (const [message, body] of orderNotes[
      index % orderNotes.length
    ].entries())
      required(
        await sendOrderMessage(db, message === 1 ? maker : buyer, order, body),
        "send order message",
      );
    const variation = index % 7;
    if (variation === 0) continue;
    if (variation === 1 && item.type !== "store") {
      if ((await actOnOrder(db, maker, order, { type: "reject" })) !== "saved")
        throw new Error("Showcase decline failed");
      continue;
    }
    if (variation === 2) {
      if ((await actOnOrder(db, buyer, order, { type: "release" })) !== "saved")
        throw new Error("Showcase release failed");
      continue;
    }
    if (item.type !== "store") {
      const current = (
        await db.query<{ state: State }>(
          "SELECT state FROM karigar.orders WHERE id=$1",
          [order],
        )
      ).rows[0].state;
      if (
        current === "pending" &&
        (await actOnOrder(db, maker, order, { type: "accept" })) !== "saved"
      )
        throw new Error("Showcase maker confirmation failed");
    }
    if (variation === 3) continue;
    const declined = variation === 4;
    if (
      (await actOnOrder(db, buyer, order, {
        type: "pay",
        key: randomUUID(),
        accepts: true,
        failure: declined,
      })) !== (declined ? "declined" : "saved")
    )
      throw new Error("Showcase simulated payment failed");
    if (variation !== 6) continue;
    const carrier =
      item.type === "store"
        ? (
            await db.query<{ id: string }>(
              "SELECT id FROM karigar.accounts WHERE email='admin@karigar.test'",
            )
          ).rows[0].id
        : maker;
    for (const from of ["paid", "preparing", "packed", "dispatched"] as const)
      if (
        (await actOnOrder(db, carrier, order, {
          type: "advance",
          from,
          failure: false,
        })) !== "saved"
      )
        throw new Error("Showcase fulfilment failed");
  }
  return orderRows;
}

async function exampleProjects(
  db: PGlite,
  buyers: Actor[],
  image: Uint8Array,
  staff: Record<string, string>,
) {
  for (const [index, object] of [
    "Indented wall hanging",
    "Indigo stair landing",
    "Tall cotton panel",
    "Quiet window cloth",
    "Ochre wall bands",
    "Hallway hanging",
    "Natural cotton diptych",
    "Narrow border sample",
    "Pale striped hanging",
    "Small landing panel",
    "Soft fringe study",
    "Framed textile study",
  ].entries()) {
    const buyer = buyers[index].id;
    const physical = index === 1 || index === 5;
    const maker = staff["river-artisan"];
    const coordinator = staff["river-coordinator"];
    const id = required(
      await createCommission(
        db,
        buyer,
        "woven-wall-study",
        {
          object,
          dimensions: `${45 + index * 2} × ${60 + index} cm`,
          materials: "Indigo and natural cotton",
          requirements: "Mark the proposed hanging points on the brief.",
          flexibility:
            "Border width and fringe can be reviewed with the maker.",
          budgetMin: 150000,
          budgetMax: 350000,
          date: "",
        },
        physical ? "physical" : "digital",
        "en",
        [
          {
            bytes: image,
            mime: "image/png",
            alt: "Illustrative woven reference",
            note: "Palette and spacing reference",
          },
        ],
      ),
      "commission brief",
    );
    async function action(account: string, cmd: CommissionCommand) {
      const result = await actOnCommission(db, account, id, cmd);
      if (result.code !== "saved")
        throw new Error(
          `Showcase commission ${cmd.type} returned ${result.code}`,
        );
    }
    if (index % 5 === 0 && !physical) continue;
    await action(buyer, { type: "send", confirms: true, failure: false });
    if (physical) {
      await action(coordinator, {
        type: "prepare",
        evidence: "Printed the approved illustrative reference sheet.",
      });
      await action(coordinator, {
        type: index === 5 ? "delivery-failed" : "deliver",
        evidence:
          index === 5
            ? "The simulated visit could not be completed."
            : "The maker received the simulated print pack.",
      });
      if (index === 5) continue;
    }
    if (index % 5 === 2) {
      await action(maker, { type: "decline" });
      continue;
    }
    if (index % 5 === 3) {
      await action(buyer, { type: "withdraw" });
      continue;
    }
    await action(maker, { type: "review-references", confirmed: true });
    await action(maker, { type: "interested" });
    await action(buyer, {
      type: "post",
      body: sampleBuyerMessage,
      source: "en",
      voice: false,
      reply: "",
      relay: true,
      failure: index === 1,
      ambiguous: false,
    });
    const message = required(
      (await commissionDetail(db, buyer, id))?.messages[0],
      "commission call",
    ).id;
    if (index === 1)
      await action(buyer, { type: "retry", message, failure: false });
    await action(buyer, { type: "simulate-phone-reply", message });
    if (index === 4) {
      const notes = {
        design: "दीवार की सजावट",
        specification: "सूती और नील",
        variation: "रंग में हल्का अंतर",
        timing: "बनाने में पंद्रह दिन",
        revisions: "एक संशोधन",
        cancellation: "काम से पहले समीक्षा",
      };
      await action(maker, {
        type: "draft",
        edit: 0,
        input: {
          ...notes,
          language: "hi",
          artwork: 210000,
          service: 10000,
          shipping: 16000,
          advance: 70000,
          materialsAdvance: 40000,
          buyerText: {
            design: "Woven wall panel",
            specification: "Natural cotton and indigo",
            variation: "Allow slight tone variation",
            timing: "Fifteen making days",
            revisions: "One included revision",
            cancellation: "Review before making starts",
          },
        },
      });
      await action(maker, { type: "issue", edit: 1, confirmed: true });
      for (const account of [maker, buyer])
        await action(account, {
          type: "approve",
          version: 1,
          confirmed: true,
          note: "",
          failure: false,
        });
      await action(buyer, {
        type: "advance",
        version: 1,
        confirmed: true,
        note: "",
        failure: false,
      });
      await action(maker, {
        type: "progress",
        from: "making",
        note: "The workshop completed the woven panel in this scenario.",
        failure: false,
      });
    }
  }
}

export async function populateShowcase(db: PGlite, password: string) {
  await seed(db, password, { showcase: true });
  const buyers = await accounts(db, password);
  const staff = Object.fromEntries(
    (
      await db.query<{ id: string; email: string }>(
        "SELECT id,email FROM karigar.accounts WHERE role<>'buyer'",
      )
    ).rows.map(({ id, email }) => [email.split("@")[0], id]),
  );
  const image = await readFile("database/fixtures/thread-study.png");
  const orderRows = await exampleOrders(db, buyers);
  await exampleProjects(db, buyers, image, staff);
  const leads = [
    "Pair of nesting cups",
    "Twisted fringe",
    "Thin foot ring",
    "Printed diagonal",
    "Raised clay line",
    "Wide woven edge",
    "Incised petal",
    "Plain cloth centre",
    "Small pouring lip",
    "Double border",
  ];
  const day = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
  for (const [index, name] of leads.entries()) {
    const textile = index % 2 === 1;
    const region = textile ? "prayagraj" : "jaipur",
      craft = textile ? "textiles" : "ceramics";
    const story = required(
      await submitContribution(db, buyers[index], {
        title: name,
        body: `Fictional field note for the local showcase. This entry asks a coordinator to clarify who made the ${name.toLowerCase()} study and how its surface was finished before any profile is prepared.`,
        maker: "",
        craft,
        region,
        makerCredit: "",
        location: textile ? "Prayagraj example" : "Jaipur example",
        makerSource: "",
        relationship: "Illustrative community lead",
        contact: "",
        rights: "",
        photoCredit: "",
        rightsNotes: "",
        publicationConsent: true,
        photo: null,
      }),
      "outreach contribution",
    );
    required(
      await createCandidate(db, staff.admin, {
        story,
        name: name + " workshop lead",
        region,
        craft,
        reason: "Follow up on attribution and willingness to discuss the work.",
      }),
      "outreach candidate",
    );
  }
  for (let index = 0; index < 20; index++) {
    const sample = orderRows[index];
    const maker =
      index < 12 ? sample.maker : index % 2 ? "river-loom" : "courtyard-clay";
    const coord = required(
      (
        await db.query<{ coordinator_id: string }>(
          "SELECT coordinator_id FROM karigar.assignments WHERE maker_slug=$1 ORDER BY coordinator_id LIMIT 1",
          [maker],
        )
      ).rows[0]?.coordinator_id,
      maker,
    );
    const caseId =
      index < 12
        ? required(
            await openHelp(db, sample.buyer, {
              category: index % 3 === 0 ? "scope" : "other",
              reason: [
                "Clarify the surface finish in the example order.",
                "Send the current making status through the order thread.",
                "Confirm whether the sample handoff needs another reference.",
              ][index % 3],
              order: sample.order,
              project: "",
            }),
            "case",
          )
        : "";
    const title =
      (index < 12
        ? "Review workshop handoff "
        : "Check workshop availability ") +
      (index + 1);
    const task = required(
      await assignTask(db, staff.admin, {
        maker,
        coordinator: coord,
        caseId,
        title,
        next: "Review the workshop brief and record the next step.",
        due: day,
      }),
      "field task",
    );
    if (index < 12) {
      const action = {
        mode: "plan",
        state: "planned",
        note: "Review the sample documentation with the workshop.",
        date: day,
        visitId: "",
      };
      required(await updateFieldwork(db, coord, task, action), "plan visit");
      const visit = required(
        (await fieldDetail(db, coord, task))?.visits[0],
        "visit",
      );
      required(
        await updateFieldwork(db, coord, task, {
          ...action,
          mode: "visit",
          state: index % 4 === 0 ? "missed" : "completed",
          note:
            index % 4 === 0
              ? "No handoff in this simulated visit."
              : "Reviewed the reference and noted the next workshop action.",
          visitId: visit.id,
        }),
        "visit outcome",
      );
      if (index % 3 === 0)
        required(
          await attachFieldEvidence(db, coord, task, {
            mime: "image/png",
            bytes: image,
            caption: "Illustrative field evidence for the simulated visit.",
          }),
          "field evidence",
        );
      if (index % 3 === 1)
        required(
          await updateFieldwork(db, coord, task, {
            ...action,
            mode: "task",
            state: "completed",
          }),
          "task completed",
        );
      required(
        await updateCase(db, staff.admin, caseId, {
          type: "update",
          owner: staff.admin,
          priority: index % 4 === 0 ? "high" : "normal",
          status:
            index % 3 === 1
              ? "resolved"
              : index % 3 === 2
                ? "waiting"
                : "in-progress",
          next: "Check the workshop note and respond through Help.",
          due: day,
          resolution:
            index % 3 === 1
              ? "The illustrative request was addressed and the update recorded."
              : "",
        }),
        "case update",
      );
    }
  }
}

export async function showcaseCounts(db: PGlite) {
  const tables = {
    buyers: "accounts WHERE role='buyer'",
    orders: "orders",
    projects: "commissions",
    orderMessages: "order_messages",
    commissionMessages: "commission_messages",
    fieldTasks: "field_tasks",
    visits: "field_visits",
    outreach: "outreach_matches",
    cases: "support_cases",
    notifications: "notifications",
    payouts: "order_payouts",
  };
  const counts: Record<string, number> = {};
  for (const [key, table] of Object.entries(tables))
    counts[key] = (
      await db.query<{ count: number }>(
        `SELECT count(*)::int FROM karigar.${table}`,
      )
    ).rows[0].count;
  return counts;
}
