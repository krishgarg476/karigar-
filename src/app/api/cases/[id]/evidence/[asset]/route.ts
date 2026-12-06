import { commissionMediaResponse } from "@/server/commission-media";
import { evidenceMedia } from "@/server/data/operations";
import { getActor, getDatabase } from "@/server/runtime";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; asset: string }> },
) {
  const [actor, { id, asset }] = await Promise.all([getActor(), params]);
  return commissionMediaResponse(
    actor
      ? await evidenceMedia(await getDatabase(), actor.id, id, asset)
      : null,
  );
}
