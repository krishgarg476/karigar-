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

test("cinematic home preserves readable chapters while playing at most one film", async ({
  page,
}, info) => {
  test.setTimeout(80_000);
  await page.goto("/");
  const reduced = info.project.name === "mobile";
  const hero = page.locator("#arrival video");
  await expect(page.locator("#arrival picture img")).toBeVisible();
  if (reduced) {
    await expect(hero).not.toHaveAttribute("src");
  } else {
    await expect
      .poll(() => hero.evaluate((video: HTMLVideoElement) => video.currentTime))
      .toBeGreaterThan(0.2);
    await expect(hero).toHaveJSProperty("muted", true);
  }

  const clay = page.locator(".clay-study");
  await clay.scrollIntoViewIfNeeded();
  if (reduced) {
    await expect(clay.locator(".clay-fallback figure")).toHaveCount(4);
    await expect(clay.locator("canvas")).toBeHidden();
  } else {
    await expect(clay).toHaveAttribute("data-scrub", "ready");
    await clay.evaluate((section) => {
      const absolute = section.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top: absolute + (section.clientHeight - window.innerHeight) * 0.94,
        behavior: "instant",
      });
    });
    await expect(clay).toHaveAttribute("data-step", "3");
    await expect(clay.locator('[data-clay-caption="3"]')).toBeVisible();
  }
  await expect(hero).toHaveJSProperty("paused", true);
  const loom = page.locator(".film-grid figure:nth-child(1) video");
  await loom.scrollIntoViewIfNeeded();
  await expect(
    page.getByRole("button", { name: /Play film|Pause film/ }),
  ).toHaveCount(0);
  if (reduced) await expect(loom).not.toHaveAttribute("src");
  else {
    await expect
      .poll(() => loom.evaluate((video: HTMLVideoElement) => video.currentTime))
      .toBeGreaterThan(0.1);
    expect(
      await page
        .locator("video")
        .evaluateAll(
          (videos: HTMLVideoElement[]) =>
            videos.filter((video) => !video.paused).length,
        ),
    ).toBe(1);
    const material = page.locator(".material-films");
    await material.scrollIntoViewIfNeeded();
    const fractions = () =>
      material
        .locator("video")
        .evaluateAll((videos: HTMLVideoElement[]) =>
          videos.map((video) => video.currentTime / video.duration),
        );
    await expect
      .poll(async () =>
        (await fractions()).every((value) => value > 0 && value < 1),
      )
      .toBe(true);
    await expect
      .poll(async () => {
        const [a, b] = await fractions();
        return Math.abs(a - b);
      })
      .toBeLessThan(0.05);
    await page.locator("#arrival").scrollIntoViewIfNeeded();
    await expect
      .poll(() => loom.evaluate((video: HTMLVideoElement) => video.currentTime))
      .toBeLessThan(0.1);
    await loom.scrollIntoViewIfNeeded();
    await expect
      .poll(() => loom.evaluate((video: HTMLVideoElement) => video.currentTime))
      .toBeGreaterThan(0.1);
  }
  await page.locator("#closing").scrollIntoViewIfNeeded();
  const closing = page.locator("#closing video");
  if (reduced) await expect(closing).not.toHaveAttribute("src");
  else
    await expect
      .poll(() =>
        closing.evaluate((video: HTMLVideoElement) => video.currentTime),
      )
      .toBeGreaterThan(0.2);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  if (process.env.KARIGAR_CAPTURE_SHELL === "1") {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: info.outputPath("cinematic-home.png"),
      fullPage: true,
    });
  }
});
