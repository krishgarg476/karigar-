export function isSameOrigin(request: Request) {
  const originValue = request.headers.get("origin");
  const origin =
    originValue && URL.canParse(originValue) ? new URL(originValue) : null;
  const url = new URL(request.url);
  return Boolean(
    origin &&
    origin.protocol === url.protocol &&
    origin.host === (request.headers.get("host") ?? url.host) &&
    (request.headers.get("sec-fetch-site") ?? "same-origin") === "same-origin",
  );
}
