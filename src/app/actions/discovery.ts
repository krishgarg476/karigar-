"use server";

import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  maxPhotoSize,
  submitContribution,
  updateStory,
} from "@/server/data/journal";
import { getActor, getDatabase } from "@/server/runtime";

function field(data: FormData, name: string) {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
}

async function requireBuyer() {
  const actor = await getActor();
  if (!actor) redirect("/sign-in");
  if (actor.role !== "buyer") notFound();
  return actor;
}

export async function setStorySignal(
  slug: string,
  kind: string,
  active: boolean,
) {
  const actor = await requireBuyer();
  if (
    !(await updateStory(await getDatabase(), actor, slug, {
      type: "signal",
      kind,
      active: active === true,
    }))
  )
    notFound();
  revalidatePath("/explore/" + slug);
}

export async function addStoryComment(slug: string, form: FormData) {
  const actor = await requireBuyer();
  const ok = await updateStory(await getDatabase(), actor, slug, {
    type: "comment",
    body: field(form, "comment"),
  });
  revalidatePath("/explore/" + slug);
  redirect(
    "/explore/" + slug + (ok ? "#discussion" : "?feedback=invalid#discussion"),
  );
}

export async function reportStory(slug: string, form: FormData) {
  const actor = await requireBuyer();
  const ok = await updateStory(await getDatabase(), actor, slug, {
    type: "report",
    reason: field(form, "reason"),
    body: field(form, "details"),
  });
  redirect(
    "/explore/" +
      slug +
      (ok ? "?feedback=reported#discussion" : "?feedback=invalid#discussion"),
  );
}

export async function contributeStory(form: FormData) {
  const actor = await requireBuyer();
  const upload = form.get("photo");
  const file = upload instanceof File && upload.size > 0 ? upload : null;
  if (file && file.size > maxPhotoSize)
    redirect("/explore/contribute?feedback=invalid");
  const photo = file
    ? {
        bytes: Buffer.from(await file.arrayBuffer()),
        mime: file.type,
        alt: field(form, "alt"),
      }
    : null;
  const slug = await submitContribution(await getDatabase(), actor, {
    title: field(form, "title"),
    body: field(form, "body"),
    maker: field(form, "maker"),
    craft: field(form, "craft"),
    region: field(form, "region"),
    makerCredit: field(form, "makerCredit"),
    location: field(form, "location"),
    makerSource: field(form, "makerSource"),
    relationship: field(form, "relationship"),
    contact: field(form, "contact"),
    rights: field(form, "rights"),
    photoCredit: field(form, "photoCredit"),
    rightsNotes: field(form, "rightsNotes"),
    publicationConsent: field(form, "consent") === "on",
    photo,
  });
  if (!slug) redirect("/explore/contribute?feedback=invalid");
  revalidatePath("/explore");
  redirect("/explore/" + slug + "?feedback=published");
}
