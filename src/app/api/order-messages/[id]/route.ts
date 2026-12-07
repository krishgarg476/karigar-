import { getActor, getDatabase } from "@/server/runtime";
import { isSameOrigin } from "@/server/same-origin";
import {
  communicationProviderSettings,
  openAICommunication,
} from "@/server/data/inference-provider";
import {
  acknowledgeOrder,
  orderConversation,
  orderMessageAction,
  processConsentedMessage,
  sendOrderMessage,
  updateCommunicationLanguage,
  type MessageAction,
} from "@/server/data/order-communication";

type Props = { params: Promise<{ id: string }> };
const response = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const actions: MessageAction[] = [
  "translate",
  "concern",
  "confirm",
  "relay",
  "retry",
  "respond",
];
const multipartLimit = 2_120_000;

export async function GET(request: Request, { params }: Props) {
  const [actor, { id }] = await Promise.all([getActor(), params]);
  if (!actor) return response(null, 404);
  const before = new URL(request.url).searchParams.get("before") ?? undefined;
  const thread = await orderConversation(
    await getDatabase(),
    actor.id,
    id,
    before,
  );
  return thread ? response(thread) : response(null, 404);
}

export async function POST(request: Request, { params }: Props) {
  if (!isSameOrigin(request)) return response(null, 403);
  const [actor, { id }] = await Promise.all([getActor(), params]);
  if (!actor) return response(null, 404);
  const db = await getDatabase();
  if (!(await orderConversation(db, actor.id, id))) return response(null, 404);
  if (Number(request.headers.get("content-length") ?? 0) > multipartLimit)
    return response(null, 413);
  let received = 0;
  const bounded = request.body?.pipeThrough(
    new TransformStream<Uint8Array, Uint8Array>({
      transform(chunk, controller) {
        received += chunk.byteLength;
        if (received > multipartLimit)
          controller.error(new Error("Body too large"));
        else controller.enqueue(chunk);
      },
    }),
  );
  const form = await new Response(bounded, {
    headers: { "Content-Type": request.headers.get("content-type") ?? "" },
  })
    .formData()
    .catch(() => null);
  if (!form) return response(null, received > multipartLimit ? 413 : 400);
  const value = (key: string) => {
    const field = form.get(key);
    return typeof field === "string" ? field : "";
  };
  const op = value("action");
  if (op === "read")
    return response({
      ok: await acknowledgeOrder(db, actor.id, id, value("message")),
    });
  if (op === "language")
    return response({
      ok: await updateCommunicationLanguage(db, actor.id, value("language")),
    });
  if (op === "process-provider") {
    const settings = communicationProviderSettings();
    if (!settings) return response({ ok: false }, 503);
    const ok = await processConsentedMessage(
      db,
      actor.id,
      id,
      value("message"),
      value("consent") === "1",
      openAICommunication(settings),
    );
    return response({ ok }, ok ? 200 : 422);
  }
  if (actions.some((action) => action === op)) {
    const ok = await orderMessageAction(
      db,
      actor.id,
      id,
      value("message"),
      op as MessageAction,
      value("detail"),
    );
    return response({ ok }, ok ? 200 : 422);
  }
  if (op !== "send") return response(null, 400);
  const media = form.get("attachment");
  if (media instanceof File && media.size > 2097152) return response(null, 413);
  const file =
    media instanceof File && media.size
      ? {
          mime: media.type.split(";")[0],
          bytes: new Uint8Array(await media.arrayBuffer()),
        }
      : undefined;
  const settings =
    value("consent") === "1" ? communicationProviderSettings() : null;
  const ok = await sendOrderMessage(
    db,
    actor.id,
    id,
    value("body"),
    file,
    settings ? openAICommunication(settings) : undefined,
  );
  return response({ ok }, ok ? 201 : 422);
}
