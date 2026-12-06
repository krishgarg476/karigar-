import "server-only";

export const commissionPrivateHeaders = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
};

export function commissionMediaResponse(
  asset: { mime: string; content: Uint8Array } | null,
) {
  if (!asset)
    return new Response(null, {
      status: 404,
      headers: commissionPrivateHeaders,
    });
  return new Response(new Uint8Array(asset.content), {
    headers: { ...commissionPrivateHeaders, "Content-Type": asset.mime },
  });
}
