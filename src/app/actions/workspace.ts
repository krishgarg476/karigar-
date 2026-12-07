"use server";

import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { localeCookie } from "@/lib/i18n";
import { getActor, getDatabase } from "@/server/runtime";
import { workspacePaths } from "@/server/data/identity";
import {
  assignment,
  assignTask,
  attachFieldEvidence,
  openHelp,
  updateCase,
  updateFieldwork,
} from "@/server/data/operations";
import {
  assistedPhone,
  commissionLimit,
  decideListing,
  draftListing,
  receiveStoreArtwork,
  listingAvailability,
  makerConsent,
  onboarding,
  profileDraft,
  provisionMaker,
  recordOutreachMatch,
  saveArtwork,
  storyDraft,
} from "@/server/data/maker-operations";
import {
  createCandidate,
  queueNote,
  readNotifications,
  sendOrderMessage,
  updateSettings,
} from "@/server/data/workspace-queries";
import { issueReview } from "@/server/data/review";

const field = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
};

async function signedIn() {
  const actor = await getActor();
  if (!actor) redirect("/sign-in");
  return actor;
}

const section = (value: string, fallback: string) =>
  /^\/[a-z]+(?:\/[a-z0-9-]+){0,3}$/.test(value) ? value : fallback;

function finish(path: string, ok: boolean): never {
  redirect(path + "?feedback=" + (ok ? "saved" : "blocked"));
}

export async function helpIntake(form: FormData) {
  const actor = await signedIn();
  const id = await openHelp(await getDatabase(), actor.id, {
    category: field(form, "category"),
    reason: field(form, "reason"),
    order: field(form, "order"),
    project: field(form, "project"),
  });
  if (id) redirect("/cases/" + id);
  finish(workspacePaths[actor.role] + "/help", false);
}

export async function caseAction(
  id: string,
  type: "update" | "note" | "evidence",
  form: FormData,
) {
  const actor = await signedIn(),
    db = await getDatabase();
  const path = "/cases/" + encodeURIComponent(id);
  if (type === "update")
    finish(
      path,
      await updateCase(db, actor.id, id, {
        type,
        owner: field(form, "owner"),
        priority: field(form, "priority"),
        status: field(form, "status"),
        next: field(form, "next"),
        due: field(form, "due"),
        resolution: field(form, "resolution"),
      }),
    );
  const internal = form.get("internal") === "on";
  if (type === "note")
    finish(
      path,
      await updateCase(db, actor.id, id, {
        type,
        note: field(form, "note"),
        internal,
      }),
    );
  if (type !== "evidence") notFound();
  const file = form.get("file");
  if (!(file instanceof File) || !file.size || file.size > 1048576)
    finish(path, false);
  finish(
    path,
    await updateCase(db, actor.id, id, {
      type,
      caption: field(form, "caption"),
      internal,
      mime: file.type,
      bytes: Buffer.from(await file.arrayBuffer()),
    }),
  );
}

export async function fieldAction(
  maker: string,
  type: "assign" | "task" | "plan" | "visit" | "update" | "evidence",
  form: FormData,
) {
  const actor = await signedIn(),
    db = await getDatabase();
  if (type === "assign")
    finish(
      "/admin/coordinator-management",
      await assignment(db, actor.id, {
        maker: maker || field(form, "maker"),
        coordinator: field(form, "coordinator"),
        move: form.get("move") === "on",
      }),
    );
  if (type === "task") {
    const id = await assignTask(db, actor.id, {
      maker: maker || field(form, "maker"),
      coordinator: field(form, "coordinator"),
      caseId: field(form, "caseId"),
      title: field(form, "title"),
      next: field(form, "next"),
      due: field(form, "due"),
    });
    if (id) redirect("/field-tasks/" + id);
    const caseId = field(form, "caseId");
    finish(
      caseId
        ? "/cases/" + encodeURIComponent(caseId)
        : "/admin/coordinator-management",
      false,
    );
  }
  if (type === "evidence") {
    const file = form.get("file");
    if (!(file instanceof File) || !file.size || file.size > 1048576)
      finish("/field-tasks/" + encodeURIComponent(maker), false);
    finish(
      "/field-tasks/" + encodeURIComponent(maker),
      await attachFieldEvidence(db, actor.id, maker, {
        mime: file.type,
        bytes: Buffer.from(await file.arrayBuffer()),
        caption: field(form, "caption"),
      }),
    );
  }
  finish(
    "/field-tasks/" + encodeURIComponent(maker),
    await updateFieldwork(db, actor.id, maker, {
      mode: type === "update" ? "task" : type,
      state: field(form, "state"),
      note: field(form, "note"),
      date: field(form, "date"),
      visitId: field(form, "visit"),
    }),
  );
}

export async function makerAction(maker: string, type: string, form: FormData) {
  const actor = await signedIn(),
    db = await getDatabase(),
    path = "/operations/makers/" + encodeURIComponent(maker);
  const checked = form.get("confirm") === "on";
  let ok = false;
  switch (type) {
    case "onboarding":
      ok = await onboarding(db, actor.id, maker, {
        stage: field(form, "stage"),
        story: field(form, "story"),
        selling: field(form, "selling"),
        device: field(form, "device"),
        hours: field(form, "hours"),
        note: field(form, "note"),
        phone: field(form, "phone"),
        language: field(form, "language"),
        channel: field(form, "channel"),
      });
      break;
    case "phone-help":
      ok = await assistedPhone(
        db,
        actor.id,
        maker,
        field(form, "note"),
        form.get("missed") === "on",
      );
      break;
    case "provision":
      ok = await provisionMaker(db, actor.id, maker, field(form, "email"));
      break;
    case "profile-draft":
      ok = await profileDraft(db, actor.id, maker, field(form, "biography"));
      break;
    case "story-draft":
      ok = await storyDraft(
        db,
        actor.id,
        maker,
        field(form, "title"),
        field(form, "body"),
        field(form, "craft"),
      );
      break;
    case "profile":
    case "story":
    case "selling":
      ok =
        checked &&
        (await makerConsent(db, actor.id, maker, type, field(form, "subject")));
      break;
    case "listing-draft": {
      const price = field(form, "price"),
        offer = field(form, "offer");
      const encodedRules = field(form, "rules");
      let rules: unknown;
      if (encodedRules) {
        if (encodedRules.length > 18_000) break;
        try {
          rules = JSON.parse(encodedRules);
        } catch {
          break;
        }
        if (!rules) break;
      }
      ok = await draftListing(db, actor.id, maker, {
        existing: field(form, "listing"),
        craft: field(form, "craft"),
        title: field(form, "title"),
        material: field(form, "material"),
        description: field(form, "description"),
        type: offer,
        price:
          offer === "commission"
            ? null
            : /^\d+(\.\d{1,2})?$/.test(price)
              ? Math.round(Number(price) * 100)
              : NaN,
        terms: field(form, "terms"),
        dimensions: field(form, "dimensions"),
        rules,
      });
      break;
    }
    case "receive-custody":
      ok =
        checked &&
        (await receiveStoreArtwork(
          db,
          actor.id,
          maker,
          field(form, "listing"),
          field(form, "reference"),
          field(form, "condition"),
        ));
      break;
    case "publish":
    case "decline":
      ok =
        checked &&
        (await decideListing(
          db,
          actor.id,
          maker,
          field(form, "draft"),
          type === "publish",
        ));
      break;
    case "pause":
    case "resume":
      ok = await listingAvailability(
        db,
        actor.id,
        maker,
        field(form, "listing"),
        type === "resume",
      );
      break;
    case "capacity":
      ok =
        checked &&
        (await commissionLimit(
          db,
          actor.id,
          maker,
          Number(field(form, "limit")),
        ));
      break;
    case "review-link": {
      const token = await issueReview(db, field(form, "story"), actor.id).catch(
        () => null,
      );
      if (token) redirect("/story-review/" + token);
      break;
    }
    default:
      notFound();
  }
  finish(path, ok);
}

export async function outreachAction(type: "match" | "create", form: FormData) {
  const actor = await signedIn(),
    db = await getDatabase();
  if (type === "match")
    finish(
      "/admin/artisans",
      await recordOutreachMatch(
        db,
        actor.id,
        field(form, "story"),
        field(form, "maker"),
        field(form, "reason"),
      ),
    );
  const maker = await createCandidate(db, actor.id, {
    story: field(form, "story"),
    name: field(form, "name"),
    region: field(form, "region"),
    craft: field(form, "craft"),
    reason: field(form, "reason"),
  });
  if (maker) redirect("/operations/makers/" + maker);
  finish("/admin/artisans", false);
}

export async function savePiece(listing: string, save: boolean, back: string) {
  const actor = await signedIn();
  finish(
    section(back, "/buyer/saved"),
    await saveArtwork(await getDatabase(), actor.id, listing, save),
  );
}

export async function postOrderMessage(id: string, form: FormData) {
  const actor = await signedIn();
  finish(
    "/order-messages/" + encodeURIComponent(id),
    await sendOrderMessage(
      await getDatabase(),
      actor.id,
      id,
      field(form, "body"),
    ),
  );
}

export async function markInbox() {
  const actor = await signedIn();
  await readNotifications(await getDatabase(), actor.id);
  redirect(workspacePaths[actor.role] + "/notifications");
}

export async function saveWorkspaceSettings(form: FormData) {
  const actor = await signedIn();
  const locale = field(form, "locale");
  const ok = await updateSettings(await getDatabase(), actor.id, {
    name: field(form, "name"),
    mobile: field(form, "mobile"),
    locale,
    channel: field(form, "channel"),
    language: field(form, "language"),
    phone: field(form, "phone"),
    messageLanguage: field(form, "messageLanguage"),
  });
  if (ok && (locale === "en" || locale === "hi"))
    (await cookies()).set(localeCookie, locale, {
      path: "/",
      sameSite: "lax",
      maxAge: 31536000,
    });
  finish(workspacePaths[actor.role] + "/settings", ok);
}

export async function saveQueueNote(form: FormData) {
  const actor = await signedIn();
  finish(
    "/admin/settings",
    (await queueNote(await getDatabase(), actor.id, field(form, "note"))) !==
      null,
  );
}
