import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page, context, baseURL }) => {
  const url = baseURL ?? "http://127.0.0.1:3100";
  await context.addCookies([
    { name: "karigar_landing_seen_v1", value: "1", url },
  ]);
  await page.addInitScript(() => {
    window.localStorage.setItem("karigar_landing_seen_v1", "1");
  });
});

test("expanded public catalogue links editorial, makers, search and filtered artwork", async ({
  page,
  request,
}, info) => {
  test.skip(
    process.env.KARIGAR_SHOWCASE_TEST !== "1",
    "Uses the expanded persistent catalogue fixture.",
  );
  const response = await request.get("/api/catalogue");
  expect(await response.text()).not.toMatch(
    /DEMO-PRIVATE|karigar\.test|private_contact_lead|payout_reference/,
  );
  const catalogue = await response.json();
  expect(catalogue.listings).toHaveLength(22);
  expect(catalogue.makers).toHaveLength(7);
  expect(catalogue.stories).toHaveLength(16);
  expect((await request.get("/api/media/review-study")).status()).toBe(404);

  await page.goto("/");
  await expect(page.locator("#collection .listing-card")).toHaveCount(8);
  await expect(page.locator("#makers .maker-card")).toHaveCount(4);
  await expect(page.locator("#journal .story-card")).toHaveCount(4);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  if (process.env.KARIGAR_CAPTURE_SHELL === "1") {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: info.outputPath("expanded-home.png"),
      fullPage: true,
    });
  }
  await page.goto(
    "/shop?craft=metalwork&region=prayagraj&maker=hammer-and-hollow&type=store&material=Brass&max=3500",
  );
  await expect(page.locator(".listing-card")).toHaveCount(1);
  await expect(
    page.getByRole("heading", { name: "Hammered brass bowl" }),
  ).toBeVisible();
  await page.getByRole("link", { name: /Hammered brass bowl/ }).click();
  await expect(
    page.getByRole("heading", {
      name: "You might also like",
    }),
  ).toHaveCount(1);
  await expect(
    page
      .locator("section")
      .filter({
        has: page.getByRole("heading", { name: "More from this maker" }),
      })
      .getByRole("link", { name: /Brass ripple tray/ }),
  ).toBeVisible();

  await page.goto("/explore?subject=piece&format=gallery&origin=karigar");
  await expect(page.locator(".story-card")).toHaveCount(2);
  await page.getByRole("link", { name: /Where the blue stops/ }).click();
  await expect(
    page.getByRole("link", { name: "Kiln Margin", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Blue-earth vase/ }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Kiln Margin", exact: true })
    .first()
    .click();
  await expect(
    page.getByRole("heading", { name: "Kiln Margin", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".listing-card")).toHaveCount(5);
  await expect(
    page.getByRole("link", { name: /Pale lidded jar/ }),
  ).toBeVisible();

  await page.goto("/search?q=block+printing");
  await expect(
    page.getByRole("link", { name: /Block printing/ }),
  ).toHaveAttribute("href", "/shop?craft=block-print");
  await expect(
    page.getByRole("link", { name: /Madder repeat cloth/ }),
  ).toBeVisible();
});
