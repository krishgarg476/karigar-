"use server";

import { notFound, redirect } from "next/navigation";
import { isSecret } from "@/server/data/identity";
import { submitReview } from "@/server/data/review";
import { getDatabase } from "@/server/runtime";

export async function sendStoryRequest(token: string, data: FormData) {
  const kind = data.get("kind");
  const message = data.get("message");
  if (
    !isSecret(token) ||
    typeof kind !== "string" ||
    typeof message !== "string"
  )
    notFound();
  if (!(await submitReview(await getDatabase(), token, kind, message)))
    notFound();
  redirect("/story-review/" + token + "?status=sent");
}
