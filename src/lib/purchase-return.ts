export function purchaseReturn(value: unknown) {
  if (typeof value !== "string" || /\s/.test(value)) return "";
  const slug = "[a-z0-9][a-z0-9-]{0,79}";
  const route = new RegExp(
    `^(?:/shop/${slug}/(?:checkout|request|configure)|/commission/new\\?listing=${slug})$`,
  );
  return route.test(value) ? value : "";
}

export function purchaseAccountPath(
  page: "sign-in" | "register",
  next: string,
  invalid = false,
) {
  const query = new URLSearchParams();
  if (invalid) query.set("status", "invalid");
  if (next) query.set("next", next);
  return "/" + page + (query.size ? "?" + query : "");
}
