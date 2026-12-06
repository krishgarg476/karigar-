import { isSecret } from "@/server/data/identity";
import { readReviewMedia } from "@/server/data/review";
import { mediaResponse } from "@/server/media-response";
import { getDatabase } from "@/server/runtime";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string; token: string }> },
) {
  const { slug, token } = await params;
  if (!isSecret(token)) return mediaResponse(null);
  return mediaResponse(await readReviewMedia(await getDatabase(), token, slug));
}
