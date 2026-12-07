import { getActor, getDatabase } from "@/server/runtime";
import { orderAttachment } from "@/server/data/order-communication";
import { mediaResponse } from "@/server/media-response";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; asset: string }> },
) {
  const [actor, { id, asset }] = await Promise.all([getActor(), params]);
  return mediaResponse(
    actor
      ? await orderAttachment(await getDatabase(), actor.id, id, asset)
      : null,
    request,
  );
}
