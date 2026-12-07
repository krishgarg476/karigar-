import "server-only";

export function mediaResponse(
  asset: { mime: string; content: Uint8Array } | null,
  request?: Request,
) {
  if (!asset)
    return new Response(null, {
      status: 404,
      headers: { "Cache-Control": "private, no-store" },
    });
  const headers = new Headers({
    "Content-Type": asset.mime,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
  });
  const full = asset.content.byteLength;
  if (!request || !asset.mime.startsWith("audio/"))
    return new Response(new Uint8Array(asset.content), { headers });
  headers.set("Accept-Ranges", "bytes");
  const range = request.headers.get("range");
  if (!range) {
    headers.set("Content-Length", String(full));
    return new Response(new Uint8Array(asset.content), { headers });
  }
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const first = match?.[1];
  const last = match?.[2];
  const start = first
    ? Number(first)
    : last
      ? Math.max(0, full - Number(last))
      : full;
  const end = first && last ? Math.min(full - 1, Number(last)) : full - 1;
  if (!match || start > end || start >= full) {
    headers.set("Content-Range", "bytes */" + full);
    return new Response(null, { status: 416, headers });
  }
  headers.set("Content-Range", `bytes ${start}-${end}/${full}`);
  headers.set("Content-Length", String(end - start + 1));
  return new Response(new Uint8Array(asset.content.subarray(start, end + 1)), {
    status: 206,
    headers,
  });
}
