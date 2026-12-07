"use server";

import { notFound, redirect } from "next/navigation";
import {
  audioLimit,
  briefFields,
  proposalFields,
  referenceLimit,
  type Brief,
  type ProposalInput,
  type ReferenceRoute,
} from "@/lib/commission";
import {
  actOnCommission,
  createCommission,
  type CommissionCommand,
  type Upload,
} from "@/server/data/commissions";
import { getActor, getDatabase } from "@/server/runtime";

const field = (data: FormData, id: string) => {
  const value = data.get(id);
  return typeof value === "string" ? value.trim() : "";
};
const amount = (data: FormData, id: string) => {
  const value = field(data, id);
  return /^\d{1,7}(\.\d{1,2})?$/.test(value)
    ? Math.round(Number(value) * 100)
    : NaN;
};
const language = (data: FormData, id: string) => field(data, id) as "en" | "hi";
const checked = (data: FormData, id: string) => data.get(id) === "on";

async function identity() {
  const actor = await getActor();
  if (!actor) redirect("/sign-in");
  return actor;
}

export async function saveBrief(slug: string, data: FormData) {
  const actor = await identity();
  if (actor.role !== "buyer") notFound();
  const back =
    "/commission/new?listing=" + encodeURIComponent(slug) + "&feedback=invalid";
  const brief = {
    ...Object.fromEntries(briefFields.map(([key]) => [key, field(data, key)])),
    budgetMin: amount(data, "budgetMin"),
    budgetMax: amount(data, "budgetMax"),
    date: field(data, "date"),
  } as Brief;
  const uploads: Upload[] = [];
  for (let index = 1; index <= 3; index++) {
    const file = data.get("reference-" + index);
    if (!(file instanceof File) || !file.size) continue;
    if (file.size > referenceLimit || !checked(data, "permission"))
      redirect(back);
    uploads.push({
      mime: file.type,
      bytes: Buffer.from(await file.arrayBuffer()),
      alt: field(data, "alt-" + index),
      note: field(data, "note-" + index),
    });
  }
  const project = await createCommission(
    await getDatabase(),
    actor.id,
    slug,
    brief,
    field(data, "route") as ReferenceRoute,
    language(data, "language"),
    uploads,
  );
  if (!project) redirect(back);
  redirect("/commissions/" + project);
}

export async function commissionAction(
  id: string,
  type: CommissionCommand["type"],
  data: FormData,
) {
  const actor = await identity();
  let action: CommissionCommand;
  const failure = field(data, "scenario") === "failure";
  const path = "/commissions/" + encodeURIComponent(id);
  switch (type) {
    case "send":
      action = { type, confirms: checked(data, "confirms"), failure };
      break;
    case "prepare":
    case "deliver":
    case "delivery-failed":
      action = { type, evidence: field(data, "evidence") };
      break;
    case "post": {
      const file = data.get("audio");
      const audio = file instanceof File && file.size ? file : null;
      if (audio && (!checked(data, "consent") || audio.size > audioLimit))
        redirect(path + "?feedback=invalid");
      action = {
        type,
        body: field(data, "body"),
        source: language(data, "language"),
        voice: checked(data, "voice"),
        reply: field(data, "reply"),
        relay: checked(data, "relay"),
        ambiguous: checked(data, "ambiguous"),
        failure,
        audio: audio
          ? {
              mime: audio.type === "audio/x-wav" ? "audio/wav" : audio.type,
              bytes: Buffer.from(await audio.arrayBuffer()),
            }
          : undefined,
      };
      break;
    }
    case "retry":
    case "heard":
      action = { type, message: field(data, "message"), failure };
      break;
    case "simulate-phone-reply":
      action = { type, message: field(data, "message") };
      break;
    case "concern":
    case "resolve":
      action = {
        type,
        message: field(data, "message"),
        detail: field(data, "detail"),
      };
      break;
    case "draft":
      action = {
        type,
        edit: Number(field(data, "edit")),
        input: {
          ...Object.fromEntries(
            proposalFields.map(([key]) => [key, field(data, key)]),
          ),
          buyerText: proposalFields.some(([key]) => field(data, "buyer-" + key))
            ? Object.fromEntries(
                proposalFields.map(([key]) => [
                  key,
                  field(data, "buyer-" + key),
                ]),
              )
            : undefined,
          artwork: amount(data, "artwork"),
          service: amount(data, "service"),
          shipping: amount(data, "shipping"),
          advance: amount(data, "advance"),
          materialsAdvance: amount(data, "materialsAdvance"),
          language: language(data, "language"),
        } as ProposalInput,
      };
      break;
    case "issue":
      action = {
        type,
        edit: Number(field(data, "edit")),
        confirmed: checked(data, "confirms"),
      };
      break;
    case "approve":
    case "advance":
    case "revision":
      action = {
        type,
        version: Number(field(data, "version")),
        confirmed: checked(data, "confirms"),
        note: field(data, "note"),
        failure,
      };
      break;
    case "progress":
      action = {
        type,
        from: field(data, "from") as Extract<
          CommissionCommand,
          { type: "progress" }
        >["from"],
        note: field(data, "note"),
        failure,
      };
      break;
    case "help":
      action = { type, note: field(data, "note") };
      break;
    case "review-references":
      action = { type, confirmed: checked(data, "confirms") };
      break;
    case "new-link":
    case "revoke-link":
    case "interested":
    case "withdraw":
    case "decline":
      action = { type };
      break;
    default:
      notFound();
  }
  const result = await actOnCommission(
    await getDatabase(),
    actor.id,
    id,
    action,
  );
  if (result.code === "forbidden") notFound();
  if (result.token) redirect("/commission-reference/" + result.token);
  redirect(path + "?feedback=" + result.code);
}
