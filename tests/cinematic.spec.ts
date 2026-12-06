import { expect, test } from "@playwright/test";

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
  const loom = page.getByRole("button", { name: "Play · Across the warp" });
  await loom.click();
  await expect(
    page.getByRole("button", { name: "Pause · Across the warp" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Play · Lift the block" }).click();
  await expect(
    page.getByRole("button", { name: "Pause · Lift the block" }),
  ).toBeVisible();
  expect(
    await page
      .locator("video")
      .evaluateAll(
        (videos: HTMLVideoElement[]) =>
          videos.filter((video) => !video.paused).length,
      ),
  ).toBe(1);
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
