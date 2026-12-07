import { getActor, getDatabase } from "@/server/runtime";
import { isSameOrigin } from "@/server/same-origin";
import { commissionMessageCursor } from "@/server/data/messaging-inbox";
type Props = { params: Promise<{ id: string }> };
async function response(params: Props["params"], seen?: string) {
  const [actor, { id }] = await Promise.all([getActor(), params]);
  const info = actor
    ? await commissionMessageCursor(await getDatabase(), actor.id, id, seen)
    : null;
  return Response.json(info, {
    status: info ? 200 : 404,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function GET(_: Request, { params }: Props) {
  return response(params);
}
export async function POST(request: Request, { params }: Props) {
  if (!isSameOrigin(request)) return new Response(null, { status: 403 });
  const data = await request.json().catch(() => null);
  return typeof data?.seen === "string"
    ? response(params, data.seen)
    : new Response(null, { status: 400 });
}
