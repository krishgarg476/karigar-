import assert from "node:assert/strict";
import test from "node:test";
import {
  nearbySpecialtyRegion,
  specialtyPlaces,
} from "../src/lib/local-specialties.ts";

const regions = specialtyPlaces.map(({ slug }) => slug);

test("location discovery matches covered cities and their surrounding areas", () => {
  assert.equal(nearbySpecialtyRegion(26.9124, 75.7873, regions), "jaipur");
  assert.equal(nearbySpecialtyRegion(25.4358, 81.8463, regions), "prayagraj");
  assert.equal(nearbySpecialtyRegion(27.1, 75.9, regions), "jaipur");
  assert.equal(nearbySpecialtyRegion(25.6, 81.9, regions), "prayagraj");
});

test("a region must be within 100 km and available in the public catalogue", () => {
  assert.equal(
    nearbySpecialtyRegion(26.9124 + 0.89, 75.7873, regions),
    "jaipur",
  );
  assert.equal(nearbySpecialtyRegion(26.9124 + 0.91, 75.7873, regions), null);
  assert.equal(nearbySpecialtyRegion(28.6139, 77.209, regions), null);
  assert.equal(nearbySpecialtyRegion(51.5074, -0.1278, regions), null);
  assert.equal(nearbySpecialtyRegion(26.9124, 75.7873, ["prayagraj"]), null);
  assert.equal(nearbySpecialtyRegion(26.9124, 75.7873, []), null);
});

test("invalid coordinates cannot select a region", () => {
  for (const [lat, lon] of [
    [NaN, 75],
    [26, Infinity],
    [91, 75],
    [-91, 75],
    [26, 181],
    [26, -181],
  ]) {
    assert.equal(nearbySpecialtyRegion(lat, lon, regions), null);
  }
});
