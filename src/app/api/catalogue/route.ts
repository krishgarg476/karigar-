import { publicCatalogue } from "@/server/data/catalogue";
import { getDatabase } from "@/server/runtime";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await publicCatalogue(await getDatabase()), {
    headers: { "Cache-Control": "no-store" },
  });
}
