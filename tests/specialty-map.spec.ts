import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("map pans, zooms, resets and connects region pins to promoted products", async ({
  page,
}, info) => {
  const externalTiles: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("tile.openstreetmap.org"))
      externalTiles.push(request.url());
  });
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/shop#local-craft-map");
  const map = page.getByRole("region", {
    name: "Interactive map of local specialties",
  });
  await expect(map).toHaveAttribute("data-ready", "true");
  await expect(map.locator(".leaflet-tile-loaded").first()).toBeVisible();
  await expect(map.getByRole("link", { name: "OpenStreetMap" })).toBeVisible();
  const originalZoom = Number(await map.getAttribute("data-zoom"));
  await map.getByRole("button", { name: "Zoom in", exact: true }).click();
  await expect(map).toHaveAttribute("data-zoom", String(originalZoom + 1));
  const centre = await map.getAttribute("data-centre");
  await map.press("ArrowRight");
  await expect.poll(() => map.getAttribute("data-centre")).not.toBe(centre);

  // A real drag changes the Leaflet camera, independently of region selection.
  const beforeDrag = await map.getAttribute("data-centre");
  const box = (await map.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.7);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.75, {
    steps: 12,
  });
  await page.mouse.up();
  await expect.poll(() => map.getAttribute("data-centre")).not.toBe(beforeDrag);
  await page.getByRole("button", { name: "Show all regions" }).click();
  await expect(map).toHaveAttribute("data-zoom", String(originalZoom));

  const jaipur = map.getByRole("button", {
    name: "Explore Jaipur specialties",
  });
  await jaipur.click();
  await expect(jaipur).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel("Or choose a region")).toHaveValue("jaipur");
  await expect(
    page.getByRole("heading", { name: "Made in Jaipur" }),
  ).toBeVisible();
  await expect(
    page.getByRole("complementary", { name: "Map selection" }),
  ).toContainText("1 maker · 2 pieces");
  await expect(map).toHaveAttribute("data-zoom", "7");
  await expect(map.locator(".leaflet-overlay-pane path")).toHaveCount(2);

  // Native selection and keyboard markers share one selected region.
  await page.getByLabel("Or choose a region").selectOption("prayagraj");
  await expect(
    map.getByRole("button", { name: "Explore Prayagraj specialties" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(jaipur).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Show all regions" }).click();
  await jaipur.press("Enter");
  await expect(page.getByLabel("Or choose a region")).toHaveValue("jaipur");
  await page.getByRole("button", { name: "Show all regions" }).click();
  await map
    .getByRole("button", { name: "Explore Prayagraj specialties" })
    .press("Space");
  await expect(page.getByLabel("Or choose a region")).toHaveValue("prayagraj");
  await page.getByRole("button", { name: "Clear region" }).click();
  await expect(jaipur).toHaveAttribute("aria-pressed", "false");
  await expect(map).toHaveAttribute("data-zoom", String(originalZoom));

  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  await map.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("interactive-craft-map.png") });
  const axe = await new AxeBuilder({ page })
    .include("#local-craft-map")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(axe.violations).toEqual([]);
  expect(externalTiles).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test("tile failure preserves region selection and map retry recovers", async ({
  page,
}) => {
  let failing = true;
  await page.route("**/assets/maps/test-tile.svg", async (route) => {
    if (failing) await route.abort();
    else await route.continue();
  });
  await page.goto("/shop#local-craft-map");
  const map = page.getByRole("region", {
    name: "Interactive map of local specialties",
  });
  await expect(map).toHaveAttribute("data-ready", "true");
  await expect(
    page.getByText("Some map tiles couldn’t load.", { exact: false }),
  ).toBeVisible();
  await map
    .getByRole("button", { name: "Explore Prayagraj specialties" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Made in Prayagraj" }),
  ).toBeVisible();
  failing = false;
  await page.getByRole("button", { name: "Retry map" }).click();
  await expect(map.locator(".leaflet-tile-loaded").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Retry map" })).toHaveCount(0);
  await expect(page.getByLabel("Or choose a region")).toHaveValue("prayagraj");
  await expect(
    map.getByRole("button", { name: "Explore Prayagraj specialties" }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("map labels and region details follow Hindi preference", async ({
  page,
}) => {
  await page.goto("/shop#local-craft-map");
  await page.getByRole("button", { name: "हिन्दी" }).click();
  const map = page.getByRole("region", { name: "स्थानीय शिल्प का इंटरैक्टिव नक्शा" });
  await expect(map).toHaveAttribute("data-ready", "true");
  await map.getByRole("button", { name: "शिल्प देखें: जयपुर", exact: true }).click();
  await expect(page.getByLabel("या क्षेत्र चुनें")).toHaveValue("jaipur");
  await expect(
    page.getByRole("heading", { name: "यहाँ की कृतियाँ: जयपुर" }),
  ).toBeVisible();
  await expect(
    map.getByRole("button", { name: "ज़ूम इन", exact: true }),
  ).toBeVisible();
});
