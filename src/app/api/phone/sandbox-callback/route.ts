import { getDatabase } from "@/server/runtime";
import { telephoneSandbox } from "@/server/data/phone-sandbox";

export async function POST(request: Request) {
  const secret = process.env.KARIGAR_PHONE_SANDBOX_SECRET;
  const reply = (status: number) =>
    new Response(null, { status, headers: { "Cache-Control": "no-store" } });
  if (
    !secret ||
    secret.length < 32 ||
    (process.env.KARIGAR_MODE ?? "demo") !== "demo"
  )
    return reply(404);
  const timestamp = request.headers.get("x-karigar-time");
  const signature = request.headers.get("x-karigar-signature");
  if (!timestamp || !signature) return reply(401);
  const input = request.body?.getReader();
  if (!input) return reply(400);
  const parts: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await input.read();
    if (done) break;
    size += value.length;
    if (size > 1000) {
      await input.cancel();
      return reply(413);
    }
    parts.push(value);
  }
  const body = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  let text: string;
  try {
    text = body.decode(Buffer.concat(parts));
  } catch {
    return reply(400);
  }
  const result = await telephoneSandbox(await getDatabase(), secret).receive(
    text,
    timestamp,
    signature,
  );
  return reply(
    {
      accepted: 204,
      duplicate: 204,
      forbidden: 401,
      invalid: 400,
      conflict: 409,
    }[result],
  );
}
