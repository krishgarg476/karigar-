import { readMedia } from "@/server/data/catalogue";
import { mediaResponse } from "@/server/media-response";
import { getActor, getDatabase } from "@/server/runtime";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const [{ slug }, db, actor] = await Promise.all([
    params,
    getDatabase(),
    getActor(),
  ]);
  return mediaResponse(await readMedia(db, actor?.id ?? null, slug));
}
