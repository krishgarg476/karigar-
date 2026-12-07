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

test.use({
  launchOptions: {
    args: [
      "--enable-webgl",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  },
});

test("gallery renders geometry and connects atlas, artwork controls and maker-approved sizes", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "The camera and geometry checks share one isolated desktop browser.",
  );
  test.setTimeout(110_000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.locator(".museum-canvas canvas")).toHaveCount(0);
  await page.getByRole("button", { name: "Enter the 3D gallery" }).click();
  const gallery = page.locator(".museum-canvas canvas");
  await expect(gallery).toBeVisible();
  const firstView = await gallery.screenshot({
    path: info.outputPath("gallery-entry.png"),
  });
  await page
    .getByRole("button", { name: "Ceramic ring study", exact: true })
    .click();
  await expect(page.locator(".gallery-run")).toHaveAttribute(
    "data-station",
    "3",
  );
  const ringView = await gallery.screenshot({
    path: info.outputPath("gallery-ring.png"),
  });
  expect(firstView.equals(ringView)).toBeFalsy();
  const track = page.locator(".gallery-run");
  await track.evaluate((element) => {
    window.scrollTo({
      top:
        window.scrollY +
        element.getBoundingClientRect().top +
        element.clientHeight -
        window.innerHeight * 0.65,
      behavior: "instant",
    });
  });
  await expect(track).toHaveAttribute("data-station", "4");
  if (process.env.KARIGAR_SHOWCASE_TEST === "1") {
    await expect(
      page.getByRole("link", { name: "Blue-earth vase", exact: true }),
    ).toHaveAttribute("href", "/shop/blue-earth-vase");
  }
  await page.getByRole("button", { name: "Close living gallery" }).click();
  await page.getByRole("button", { name: "Prayagraj", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "See artwork from this region" }),
  ).toHaveAttribute("href", "/shop?region=prayagraj");
  await page.goto("/shop/fluted-planter");
  const sizeReference = page
    .locator("summary")
    .filter({ hasText: "Size reference" });
  await sizeReference.click();
  await expect(
    page.getByRole("img", {
      name: "Listed measurements shown relative to a 10 centimetre reference",
    }),
  ).toBeVisible();
  await sizeReference.click();
  await page.getByRole("button", { name: "Inspect in 3D" }).click();
  const planter = page.locator(".object-stage canvas");
  await expect(planter).toBeVisible();
  await planter.screenshot({ path: info.outputPath("planter.png") });
  const tilt = page.getByRole("slider", { name: "Tilt" });
  await tilt.focus();
  await page.keyboard.press("End");
  await expect(tilt).toHaveValue("25");
  await planter.screenshot({ path: info.outputPath("planter-tilt.png") });
  await page.getByRole("button", { name: "Magnify illustration" }).click();
  const modal = page.getByRole("dialog", {
    name: "Magnified artwork illustration",
  });
  await expect(modal).toBeVisible();
  await modal.getByRole("slider").focus();
  await page.keyboard.press("End");
  await expect(modal.getByRole("slider")).toHaveValue("220");
  await page.keyboard.press("Escape");
  await expect(modal).toBeHidden();
  await expect(
    page.getByRole("button", { name: "Magnify illustration" }),
  ).toBeFocused();

  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("buyer@karigar.test");
  await page.getByLabel("Password").fill("karigar-fixture-only-29");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/shop/fluted-planter/configure");
  await page.getByRole("button", { name: "Inspect in 3D" }).click();
  await expect(page.getByText(/Compact · 14 × 16 cm/).last()).toBeVisible();
  const compact = await page.locator(".object-stage canvas").screenshot();
  await page.getByRole("radio", { name: /Large · 19 × 22 cm/ }).check();
  await expect(page.getByText(/Large · 19 × 22 cm/).last()).toBeVisible();
  const large = await page
    .locator(".object-stage canvas")
    .screenshot({ path: info.outputPath("planter-large.png") });
  expect(compact.equals(large)).toBeFalsy();
  await page.getByRole("radio", { name: /Hand burnished/ }).check();
  await expect(
    page.getByRole("button", { name: "Review configuration" }),
  ).toBeDisabled();
  expect(errors).toEqual([]);
});

test("unavailable WebGL keeps the poster, artwork links and atlas functional", async ({
  page,
}, info) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      options?: unknown,
    ) {
      if (type.startsWith("webgl")) return null;
      return Reflect.apply(original, this, [type, options]);
    } as typeof original;
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Enter the 3D gallery" }).click();
  await expect(
    page.getByRole("status").getByText(/3D is unavailable/),
  ).toBeVisible();
  await expect(page.locator("#living-gallery img")).toBeVisible();
  await page.getByRole("button", { name: "Prayagraj", exact: true }).click();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  await page
    .locator("#craft-atlas")
    .screenshot({ path: info.outputPath("atlas.png") });
});

test("public motion stays optional and connected across editorial pages and breakpoints", async ({
  page,
}, info) => {
  test.skip(
    process.env.KARIGAR_SHOWCASE_TEST !== "1",
    "Uses the expanded editorial and artwork fixtures.",
  );
  test.setTimeout(100_000);
  const audioRequested = new Set<string>();
  page.on("request", (request) => {
    if (request.url().includes("/assets/audio/"))
      audioRequested.add(request.url());
  });
  await page.goto("/");
  await expect(
    page.getByRole("navigation", { name: "Homepage chapters" }),
  ).toBeVisible();
  expect(audioRequested.size).toBe(0);
  await page
    .getByRole("button", { name: "Listen to workshop ambience" })
    .click();
  await expect(
    page.getByRole("button", { name: "Turn ambience off" }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(audioRequested.size).toBe(3);
  await page.locator("#journal").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Turn ambience off" }).click();
  await expect(
    page.getByRole("button", { name: "Listen to workshop ambience" }),
  ).toHaveAttribute("aria-pressed", "false");

  if (info.project.name === "desktop") {
    const rail = page.locator(".home-makers");
    await page.getByRole("button", { name: "Next makers" }).click();
    await expect
      .poll(() => rail.evaluate((element) => element.scrollLeft))
      .toBeGreaterThan(50);
  }
  await expect(page.locator(".relay-demonstration li")).toHaveCount(3);
  await expect(page.locator(".relay-wave rect")).toHaveCount(16);
  await page.goto("/shop?craft=metalwork");
  const brass = page.locator(".listing-card").filter({
    has: page.getByRole("heading", { name: "Hammered brass bowl" }),
  });
  if (info.project.name === "desktop") {
    await brass.hover();
    await expect(brass.locator(".listing-alternate")).toHaveCSS("opacity", "1");
  }
  await brass.getByRole("link").click();
  await expect(page.locator(".piece-media")).toHaveCount(2);
  await expect(page.locator(".piece-media").first()).toHaveCSS(
    "view-transition-name",
    "artwork-hammered-brass-bowl",
  );
  await page.goto("/explore/reading-a-clay-surface");
  await page
    .getByRole("navigation", { name: "Story sections" })
    .getByRole("link", { name: "The story" })
    .click();
  await expect(page).toHaveURL(/#story-text$/);

  if (process.env.KARIGAR_CAPTURE_SHELL === "1") {
    const viewports =
      info.project.name === "desktop"
        ? [
            { label: "desktop", width: 1440, height: 900 },
            { label: "tablet", width: 820, height: 1060 },
          ]
        : [{ label: "mobile", width: 320, height: 800 }];
    for (const { label, width, height } of viewports) {
      await page.setViewportSize({ width, height });
      for (const [path, name] of [
        ["/", "home"],
        ["/explore", "explore"],
        ["/shop", "shop"],
        ["/makers/kiln-margin", "maker"],
        ["/shop/fluted-planter", "artwork"],
        ["/how-it-works", "support"],
      ]) {
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        await page.screenshot({
          path: info.outputPath(label + "-" + name + ".png"),
        });
        if (name === "home") {
          for (const id of [
            "earth-to-art",
            "journal",
            "living-gallery",
            "collection",
            "makers",
            "craft-atlas",
            "communication",
            "closing",
          ]) {
            await page
              .locator("#" + id)
              .evaluate((section) =>
                section.scrollIntoView({ block: "start", behavior: "instant" }),
              );
            await page.screenshot({
              path: info.outputPath(label + "-" + id + ".png"),
            });
          }
        }
      }
    }
  }
});
