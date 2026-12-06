import { commissionMediaResponse } from "@/server/commission-media";
import { commissionMedia } from "@/server/data/commissions";
import { getActor, getDatabase } from "@/server/runtime";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; kind: string; asset: string }> },
) {
  const [{ id, kind, asset }, actor] = await Promise.all([params, getActor()]);
  return commissionMediaResponse(
    actor && ["image", "audio"].includes(kind)
      ? await commissionMedia(
          await getDatabase(),
          { actor: actor.id, project: id },
          asset,
          kind === "audio",
        )
      : null,
  );
}
