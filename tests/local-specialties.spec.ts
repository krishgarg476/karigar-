import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page, context, baseURL }) => {
  await context.addCookies([
    { name: "karigar_landing_seen_v1", value: "1", url: baseURL! },
  ]);
  await page.addInitScript(() => {
    window.localStorage.setItem("karigar_landing_seen_v1", "1");
  });
});

test("manual region promotions persist, link to filtered Shop, clear, and fit both viewports", async ({
  page,
}, info) => {
  await page.goto("/");
  const spotlight = page.locator("#local-specialties");
  await expect(spotlight.getByLabel("Or choose a region")).toHaveValue("");
  await spotlight.getByLabel("Or choose a region").selectOption("jaipur");
  await expect(
    spotlight.getByRole("heading", { name: "Made in Jaipur" }),
  ).toBeVisible();
  await expect(spotlight.locator(".listing-card")).toHaveCount(2);
  await expect(
    spotlight.getByRole("heading", { name: "Border cloth" }),
  ).toHaveCount(0);
  await expect(
    spotlight.getByRole("link", { name: "Ceramics" }),
  ).toHaveAttribute("href", "/shop?region=jaipur&craft=ceramics");
  await page.reload();
  await expect(spotlight.getByLabel("Or choose a region")).toHaveValue(
    "jaipur",
  );
  await page.goto("/shop");
  await expect(spotlight.getByLabel("Or choose a region")).toHaveValue(
    "jaipur",
  );
  await spotlight.getByLabel("Or choose a region").selectOption("prayagraj");
  await expect(
    spotlight.getByRole("heading", { name: "Made in Prayagraj" }),
  ).toBeVisible();
  await expect(
    spotlight.getByRole("heading", { name: "Low clay bowl" }),
  ).toHaveCount(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  await spotlight.scrollIntoViewIfNeeded();
  await page.screenshot({
    path: info.outputPath("local-specialties.png"),
    fullPage: false,
  });
  const axe = await new AxeBuilder({ page })
    .include("#local-specialties")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(axe.violations).toEqual([]);
  await spotlight.getByRole("link", { name: "Explore this region" }).click();
  await expect(page).toHaveURL("/shop?region=prayagraj");
  await expect(spotlight).toHaveCount(0);
  await expect(page.locator(".listing-card")).toHaveCount(2);
  await page.goto("/shop");
  await spotlight.getByRole("button", { name: "Clear region" }).click();
  await page.reload();
  await expect(spotlight.getByLabel("Or choose a region")).toHaveValue("");
});

for (const place of [
  { name: "Jaipur", slug: "jaipur", latitude: 26.9124, longitude: 75.7873 },
  {
    name: "Prayagraj",
    slug: "prayagraj",
    latitude: 25.4358,
    longitude: 81.8463,
  },
]) {
  test(`location consent promotes ${place.name} and stores only its region`, async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["geolocation"]);
    await context.setGeolocation({
      latitude: place.latitude,
      longitude: place.longitude,
    });
    await page.goto("/shop");
    const spotlight = page.locator("#local-specialties");
    await expect(spotlight.getByLabel("Or choose a region")).toHaveValue("");
    await spotlight.getByRole("button", { name: "Use my location" }).click();
    await expect(
      spotlight.getByRole("heading", { name: `Made in ${place.name}` }),
    ).toBeVisible();
    await expect(spotlight.getByRole("status")).toContainText("within 100 km");
    expect(
      await page.evaluate(() =>
        localStorage.getItem("karigar_local_region_v1"),
      ),
    ).toBe(place.slug);
    const stored = await page.evaluate(() =>
      JSON.stringify({ ...localStorage, ...sessionStorage }),
    );
    expect(stored).not.toContain(String(place.latitude));
    expect(stored).not.toContain(String(place.longitude));
  });
}

test("uncovered locations never advertise a distant region as local", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 28.6139, longitude: 77.209 });
  await page.goto("/shop");
  const spotlight = page.locator("#local-specialties");
  await spotlight.getByLabel("Or choose a region").selectOption("jaipur");
  await spotlight.getByRole("button", { name: "Use my location" }).click();
  await expect(spotlight.getByRole("status")).toContainText(
    "don’t have local specialties near you yet",
  );
  await expect(spotlight.locator(".listing-card")).toHaveCount(0);
  await expect(spotlight.getByLabel("Or choose a region")).toHaveValue("");
});

for (const failure of [
  { code: 1, text: "permission was not granted" },
  { code: 2, text: "couldn’t find your location" },
  { code: 3, text: "took too long" },
]) {
  test(`location failure ${failure.code} leaves manual choice available`, async ({
    page,
  }) => {
    await page.addInitScript((code) => {
      Object.defineProperty(navigator, "geolocation", {
        configurable: true,
        value: {
          getCurrentPosition: (
            _success: unknown,
            error: (result: { code: number }) => void,
          ) => error({ code }),
        },
      });
    }, failure.code);
    await page.goto("/shop");
    const spotlight = page.locator("#local-specialties");
    await spotlight.getByRole("button", { name: "Use my location" }).click();
    await expect(spotlight.getByRole("status")).toContainText(failure.text);
    await spotlight.getByLabel("Or choose a region").selectOption("prayagraj");
    await expect(
      spotlight.getByRole("heading", { name: "Made in Prayagraj" }),
    ).toBeVisible();
  });
}

test("late location results cannot overwrite a manual choice", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "geolocation", {
      configurable: true,
      value: {
        getCurrentPosition: (
          success: (result: {
            coords: { latitude: number; longitude: number };
          }) => void,
        ) => {
          Object.defineProperty(window, "finishLocation", {
            value: () =>
              success({ coords: { latitude: 26.9124, longitude: 75.7873 } }),
          });
        },
      },
    });
  });
  await page.goto("/shop");
  const spotlight = page.locator("#local-specialties");
  await spotlight.getByRole("button", { name: "Use my location" }).click();
  await expect(
    spotlight.getByRole("button", { name: "Finding your location…" }),
  ).toBeDisabled();
  await spotlight.getByLabel("Or choose a region").selectOption("prayagraj");
  await page.evaluate(() =>
    (window as unknown as { finishLocation: () => void }).finishLocation(),
  );
  await expect(spotlight.getByLabel("Or choose a region")).toHaveValue(
    "prayagraj",
  );
});

test("blocked storage still permits selection and Hindi promotion", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get: () => {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
  });
  await page.goto("/shop");
  const spotlight = page.locator("#local-specialties");
  await spotlight.getByLabel("Or choose a region").selectOption("jaipur");
  await expect(
    spotlight.getByRole("heading", { name: "Made in Jaipur" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "हिन्दी" }).click();
  await expect(
    spotlight.getByRole("heading", { name: "आपके आसपास के खास शिल्प।" }),
  ).toBeVisible();
  await spotlight.getByLabel("या क्षेत्र चुनें").selectOption("prayagraj");
  await expect(
    spotlight.getByRole("heading", { name: "यहाँ की कृतियाँ: प्रयागराज" }),
  ).toBeVisible();
});
