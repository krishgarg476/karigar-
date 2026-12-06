import { commissionMediaResponse } from "@/server/commission-media";
import { fieldEvidence } from "@/server/data/operations";
import { getActor, getDatabase } from "@/server/runtime";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; asset: string }> },
) {
  const [actor, { id, asset }] = await Promise.all([getActor(), params]);
  return commissionMediaResponse(
    actor
      ? await fieldEvidence(await getDatabase(), actor.id, id, asset)
      : null,
  );
}
