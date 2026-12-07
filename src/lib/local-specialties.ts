// City centres already used by the craft atlas. Coverage is a discovery radius,
// not a delivery area or a claim about a craft's exclusive place of origin.
export const specialtyPlaces = [
  { slug: "jaipur", latitude: 26.9124, longitude: 75.7873 },
  { slug: "prayagraj", latitude: 25.4358, longitude: 81.8463 },
] as const;

export const specialtyRadiusKm = 100;

export type SpecialtyMapRegion = {
  slug: string;
  name: string;
  craftNames: string[];
  listingCount: number;
  makerCount: number;
};

export function nearbySpecialtyRegion(
  latitude: number,
  longitude: number,
  availableRegions: readonly string[],
): string | null {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  )
    return null;

  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const nearby = specialtyPlaces
    .filter(({ slug }) => availableRegions.includes(slug))
    .map((place) => {
      const a =
        Math.sin(radians(place.latitude - latitude) / 2) ** 2 +
        Math.cos(radians(latitude)) *
          Math.cos(radians(place.latitude)) *
          Math.sin(radians(place.longitude - longitude) / 2) ** 2;
      return {
        slug: place.slug,
        distance: 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, a))),
      };
    })
    .sort((a, b) => a.distance - b.distance)[0];
  return nearby && nearby.distance <= specialtyRadiusKm ? nearby.slug : null;
}
