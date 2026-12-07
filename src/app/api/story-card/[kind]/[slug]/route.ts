import QRCode from "qrcode";
import { publicCardRecord, publicCardUrl } from "@/server/story-card";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ kind: string; slug: string }> },
) {
  const { kind, slug } = await params;
  const record = await publicCardRecord(kind, slug);
  if (!record) return new Response(null, { status: 404 });
  const url = publicCardUrl(record.path);
  if (!url) return new Response(null, { status: 503 });
  const headers = new Headers({
    "Content-Type": "image/png",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  if (new URL(request.url).searchParams.get("download") === "1")
    headers.set(
      "Content-Disposition",
      `attachment; filename="karigar-${slug}.png"`,
    );
  const png = await QRCode.toBuffer(url.href, {
    errorCorrectionLevel: "M",
    margin: 4,
    width: 360,
  });
  return new Response(new Uint8Array(png), { headers });
}
