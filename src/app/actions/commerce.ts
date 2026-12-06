"use server";

import { notFound, redirect } from "next/navigation";
import {
  actOnOrder,
  beginPurchase,
  commitSlots,
  type OrderCommand,
  type State,
} from "@/server/data/commerce";
import { getActor, getDatabase } from "@/server/runtime";

const field = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value.trim() : "";
};
const selection = (form: FormData) =>
  Object.fromEntries(
    [...form].flatMap(([key, value]) =>
      key.startsWith("choice-") && typeof value === "string"
        ? [[key.slice(7), value]]
        : [],
    ),
  );

async function actor() {
  const current = await getActor();
  if (!current) redirect("/sign-in");
  return current;
}

export async function startPurchase(
  slug: string,
  intent: "checkout" | "request" | "configure",
  key: string,
  review: string,
  form: FormData,
) {
  const current = await actor();
  if (current.role !== "buyer") notFound();
  if (form.get("reviewed") !== "on")
    redirect("/shop/" + slug + "/" + intent + "?feedback=review");
  const result = await beginPurchase(
    await getDatabase(),
    current.id,
    slug,
    key,
    selection(form),
    review,
    field(form, "requested-date"),
  );
  if (!result.order)
    redirect("/shop/" + slug + "/" + intent + "?feedback=" + result.error);
  redirect("/orders/" + result.order);
}

export async function orderAction(
  order: string,
  type: OrderCommand["type"],
  form: FormData,
) {
  const current = await actor();
  let command: OrderCommand;
  switch (type) {
    case "pay":
      command = {
        type,
        key: field(form, "key"),
        failure: field(form, "scenario") === "decline",
        accepts: form.get("terms") === "on",
      };
      break;
    case "advance":
      command = {
        type,
        from: field(form, "from") as State,
        failure: field(form, "scenario") === "failure",
      };
      break;
    case "propose":
      command = { type, selected: selection(form) };
      break;
    case "offer-change":
    case "reject-change":
    case "accept-change":
      command = { type, change: field(form, "change") };
      break;
    case "help":
      command = {
        type,
        category: field(form, "category"),
        detail: field(form, "detail"),
      };
      break;
    case "accept":
    case "reject":
    case "callback":
    case "release":
    case "withdraw":
      command = { type };
      break;
    default:
      notFound();
  }
  const result = await actOnOrder(
    await getDatabase(),
    current.id,
    order,
    command,
  );
  if (result === "forbidden") notFound();
  redirect(
    "/orders/" +
      order +
      "?feedback=" +
      result +
      (type === "help" ? "#order-help" : ""),
  );
}

export async function recordSlots(slug: string, form: FormData) {
  const current = await actor();
  if (
    form.get("commitment") !== "on" ||
    !(await commitSlots(
      await getDatabase(),
      current.id,
      slug,
      Number(field(form, "count")),
    ))
  ) {
    notFound();
  }
  redirect("/studio/availability-pricing?feedback=saved");
}
