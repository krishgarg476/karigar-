import { commissionMediaResponse } from "@/server/commission-media";
import { commissionMedia } from "@/server/data/commissions";
import { getDatabase } from "@/server/runtime";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string; asset: string }> },
) {
  const { token, asset } = await params;
  return commissionMediaResponse(
    await commissionMedia(await getDatabase(), { token }, asset),
  );
}
