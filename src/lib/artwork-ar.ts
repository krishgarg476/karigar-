export const placementModels = {
  "low-clay-bowl": { diameter: 18, height: 5 },
  "fluted-planter-compact": { diameter: 14, height: 16 },
  "fluted-planter-burnished": { diameter: 14, height: 16 },
  "fluted-planter-large": { diameter: 19, height: 22 },
  "round-shoulder-vessel": { diameter: 24, height: 22 },
} as const;

export type PlacementModel = keyof typeof placementModels;

export function placementModel(
  listing: string,
  dimensions: string | null | undefined,
  burnished = false,
): PlacementModel | undefined {
  const match = dimensions?.match(
    /(?:^|[^\d.])(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)\s*cm\s*$/i,
  );
  if (!match) return;
  const diameter = Number(match[1]),
    height = Number(match[2]);
  const key =
    listing === "fluted-planter"
      ? burnished
        ? "fluted-planter-burnished"
        : diameter === 19
          ? "fluted-planter-large"
          : "fluted-planter-compact"
      : listing;
  if (!Object.hasOwn(placementModels, key)) return;
  const model = key as PlacementModel;
  if (
    placementModels[model].diameter === diameter &&
    placementModels[model].height === height
  )
    return model;
}
