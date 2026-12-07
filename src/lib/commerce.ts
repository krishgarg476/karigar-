export type PurchaseKind = "store" | "artisan" | "made_for_you";
export type Choice = {
  id: string;
  label: string;
  hi: string;
  minor: number;
  days: number;
};
export type OptionRules = {
  baseDays: number;
  groups: { id: string; label: string; hi: string; options: Choice[] }[];
  excluded: Record<string, string>[];
};
export type Selection = Record<string, string>;

export function optionCombinations(rules: OptionRules): Selection[] {
  return rules.groups.reduce<Selection[]>(
    (selections, group) =>
      selections.flatMap((selection) =>
        group.options.map(({ id }) => ({ ...selection, [group.id]: id })),
      ),
    [{}],
  );
}

export function configuration(rules: OptionRules, selected: Selection) {
  if (
    Object.keys(selected).length !== rules.groups.length ||
    rules.excluded.some((pair) =>
      Object.entries(pair).every(([key, value]) => selected[key] === value),
    )
  )
    return null;
  let extra = 0;
  let days = rules.baseDays;
  const specifications = [];
  for (const group of rules.groups) {
    const choice = group.options.find(
      (option) => option.id === selected[group.id],
    );
    if (!choice) return null;
    extra += choice.minor;
    days += choice.days;
    specifications.push({
      group: group.label,
      groupHi: group.hi,
      value: choice.label,
      valueHi: choice.hi,
    });
  }
  return { selected, extra, days, specifications };
}

export function charges(kind: PurchaseKind, artwork: number) {
  // Fictional fixed amounts for the local demo, pending operational fee decisions.
  const service = { store: 12000, artisan: 8000, made_for_you: 10000 }[kind];
  const shipping = { store: 14000, artisan: 16000, made_for_you: 16000 }[kind];
  return {
    artwork,
    service,
    shipping,
    tax: 0,
    total: artwork + service + shipping,
  };
}

export type Quote = ReturnType<typeof charges>;
export type Specification = NonNullable<ReturnType<typeof configuration>>;
