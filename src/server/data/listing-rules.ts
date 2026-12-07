import {
  configuration,
  type OptionRules,
  type Selection,
} from "../../lib/commerce.ts";

const key = /^[a-z][a-z0-9-]{0,31}$/;
const record = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === "object" && !Array.isArray(value));
const title = (value: unknown): value is string =>
  typeof value === "string" && !!value.trim() && value.length <= 100;
const integer = (value: unknown, min: number, max: number): value is number =>
  typeof value === "number" &&
  Number.isSafeInteger(value) &&
  value >= min &&
  value <= max;

export function listingRules(input: unknown, base: number): OptionRules | null {
  if (
    !record(input) ||
    !integer(input.baseDays, 1, 365) ||
    !Array.isArray(input.groups) ||
    input.groups.length < 1 ||
    input.groups.length > 4 ||
    !Array.isArray(input.excluded) ||
    input.excluded.length > 16
  )
    return null;
  const groups: OptionRules["groups"] = [];
  for (const group of input.groups as unknown[]) {
    if (
      !record(group) ||
      typeof group.id !== "string" ||
      !key.test(group.id) ||
      groups.some(({ id }) => id === group.id) ||
      !title(group.label) ||
      !title(group.hi) ||
      !Array.isArray(group.options) ||
      group.options.length < 2 ||
      group.options.length > 5
    )
      return null;
    const options: OptionRules["groups"][number]["options"] = [];
    for (const choice of group.options as unknown[]) {
      if (
        !record(choice) ||
        typeof choice.id !== "string" ||
        !key.test(choice.id) ||
        options.some(({ id }) => id === choice.id) ||
        !title(choice.label) ||
        !title(choice.hi) ||
        !integer(choice.minor, -10000000, 10000000) ||
        !integer(choice.days, 0, 180)
      )
        return null;
      options.push({
        id: choice.id,
        label: choice.label.trim(),
        hi: choice.hi.trim(),
        minor: choice.minor,
        days: choice.days,
      });
    }
    groups.push({
      id: group.id,
      label: group.label.trim(),
      hi: group.hi.trim(),
      options,
    });
  }
  const excluded: Selection[] = [];
  for (const rule of input.excluded as unknown[]) {
    if (!record(rule)) return null;
    const entries = Object.entries(rule);
    if (
      !entries.length ||
      entries.some(
        ([group, option]) =>
          !groups
            .find(({ id }) => id === group)
            ?.options.some(({ id }) => id === option),
      )
    )
      return null;
    excluded.push(Object.fromEntries(entries) as Selection);
  }
  const rules = { baseDays: input.baseDays, groups, excluded };
  let selections: Selection[] = [{}];
  for (const group of groups)
    selections = selections.flatMap((selection) =>
      group.options.map(({ id }) => ({ ...selection, [group.id]: id })),
    );
  const quotes = selections
    .map((selection) => configuration(rules, selection))
    .filter((quote) => quote !== null);
  return quotes.length &&
    quotes.every(
      ({ extra, days }) =>
        base + extra > 0 && base + extra <= 100000000 && days <= 365,
    )
    ? rules
    : null;
}
