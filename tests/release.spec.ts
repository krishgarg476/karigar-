import { expect, test, type Page } from "@playwright/test";
import jsQR from "jsqr";

test.beforeEach(async ({ page, context, baseURL }) => {
  const url = baseURL ?? "http://127.0.0.1:3100";
  await context.addCookies([
    { name: "karigar_landing_seen_v1", value: "1", url },
  ]);
  await page.addInitScript(() => {
    window.localStorage.setItem("karigar_landing_seen_v1", "1");
  });
});

test("public QR codes decode to the exact accessible record and support print layout", async ({
  page,
}) => {
  for (const [kind, slug, path] of [
    ["artwork", "low-clay-bowl", "/shop/low-clay-bowl"],
    ["story", "clay-and-light", "/explore/clay-and-light"],
  ]) {
    await page.goto(`/story-card/${kind}/${slug}`);
    const figure = page.locator(".printable-story-card figure");
    const pixels = await figure
      .getByRole("img")
      .evaluate(async (image: HTMLImageElement) => {
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(image, 0, 0);
        return {
          width: canvas.width,
          height: canvas.height,
          bytes: [...ctx.getImageData(0, 0, canvas.width, canvas.height).data],
        };
      });
    const code = jsQR(
      new Uint8ClampedArray(pixels.bytes),
      pixels.width,
      pixels.height,
    );
    expect(code).not.toBeNull();
    expect(new URL(code!.data).pathname).toBe(path);
    await expect(figure.locator("figcaption")).toHaveText(code!.data);
    const href = await page
      .getByRole("link", { name: "Download QR image" })
      .getAttribute("href");
    expect(
      (await page.request.get(href!)).headers()["content-disposition"],
    ).toContain(`karigar-${slug}.png`);
    await page.emulateMedia({ media: "print" });
    await expect(
      page.getByRole("navigation", { name: "Main navigation" }),
    ).toBeHidden();
    await expect(figure).toBeVisible();
    await page.emulateMedia({ media: "screen" });
    await page.getByRole("link", { name: "Open original record" }).click();
    await expect(page).toHaveURL(path);
  }
  expect(
    (
      await page.request.get("/api/story-card/story/review-only-invalid")
    ).status(),
  ).toBe(404);
});

test("workshop studies and localized collection navigation work with keyboard controls", async ({
  page,
}) => {
  await page.goto("/workshop");
  await page.getByRole("link", { name: "Textile study", exact: true }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#textile-study$/);
  await page
    .getByRole("combobox", { name: "Repeat", exact: true })
    .selectOption("stripe");
  await page.getByRole("combobox", { name: "Palette" }).selectOption("1");
  await expect(
    page.getByRole("img", { name: /Clay and linen.*stripe/ }),
  ).toBeVisible();
  await page.getByLabel("Reverse colours").check();
  await page.getByRole("link", { name: /See the textile collection/ }).click();
  await expect(page).toHaveURL(/collection=thread-texture/);
  await expect(
    page.getByRole("heading", { name: "Thread & Texture" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Thread & Texture", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.goto("/search?q=pottery&type=artwork");
  await expect(page.getByRole("link", { name: /Low clay bowl/ })).toBeVisible();
});

test("artwork narration keeps the written description available without an installed voice", async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (window.speechSynthesis)
      Object.defineProperty(window.speechSynthesis, "getVoices", {
        value: () => [],
      });
  });
  await page.goto("/shop/low-clay-bowl");
  await page.getByRole("button", { name: "Listen to this artwork" }).click();
  await expect(page.getByRole("status")).toContainText(
    "An installed voice for this language is unavailable",
  );
  await expect(
    page.getByRole("heading", { name: "About the piece" }),
  ).toBeVisible();
});

type Metrics = {
  lcp: number | null;
  shift: number;
  maxEvent: number | null;
  scripts: number;
  encodedMedia: number;
  transferred: number;
  videos: number;
  navigation: number;
};

async function instrument(page: Page) {
  await page.addInitScript(() => {
    const measurements: {
      lcp: number | null;
      shift: number;
      maxEvent: number | null;
    } = { lcp: null, shift: 0, maxEvent: null };
    Object.defineProperty(window, "karigarMeasurements", {
      value: measurements,
    });
    for (const type of ["largest-contentful-paint", "layout-shift", "event"]) {
      if (!PerformanceObserver.supportedEntryTypes.includes(type)) continue;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (type === "largest-contentful-paint")
            measurements.lcp = entry.startTime;
          if (type === "layout-shift") {
            const shift = entry as PerformanceEntry & {
              hadRecentInput: boolean;
              value: number;
            };
            if (!shift.hadRecentInput) measurements.shift += shift.value;
          }
          if (type === "event")
            measurements.maxEvent = Math.max(
              measurements.maxEvent ?? 0,
              entry.duration,
            );
        }
      }).observe({ type, buffered: true });
    }
  });
}

async function sample(page: Page, path: string): Promise<Metrics> {
  await page.goto(path);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1600);
  return page.evaluate(() => {
    const entries = performance.getEntriesByType(
      "resource",
    ) as PerformanceResourceTiming[];
    const measurements = (
      window as unknown as {
        karigarMeasurements: Pick<Metrics, "lcp" | "shift" | "maxEvent">;
      }
    ).karigarMeasurements;
    return {
      ...measurements,
      scripts: entries
        .filter(
          (entry) =>
            entry.name.includes("/_next/static/") && entry.name.endsWith(".js"),
        )
        .reduce((total, entry) => total + entry.encodedBodySize, 0),
      encodedMedia: entries
        .filter((entry) => entry.name.includes("/assets/"))
        .reduce((total, entry) => total + entry.encodedBodySize, 0),
      transferred: entries.reduce(
        (total, entry) => total + entry.transferSize,
        0,
      ),
      videos: entries.filter(
        (entry) =>
          entry.name.includes("/assets/videos/") && entry.name.endsWith(".mp4"),
      ).length,
      navigation: performance.getEntriesByType("navigation")[0]?.duration ?? 0,
    };
  });
}

test("release profiles desktop, mobile and tablet with active media and real screenshots", async ({
  page,
  browser,
  baseURL,
}, info) => {
  test.skip(
    process.env.KARIGAR_RELEASE_CAPTURE !== "1",
    "Release capture and profiling are run separately.",
  );
  test.setTimeout(105000);
  const metrics: Record<string, Metrics> = {};
  await instrument(page);
  for (const [path, name] of [
    ["/", "home"],
    ["/explore", "explore"],
    ["/shop", "shop"],
    ["/shop/fluted-planter", "artwork"],
    ["/makers/courtyard-clay", "maker"],
    ["/workshop", "workshop"],
  ]) {
    metrics[name] = await sample(page, path);
    expect(
      await page.evaluate(() => document.querySelectorAll("main").length),
    ).toBe(1);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(page.viewportSize()!.width);
    await page.evaluate(async () => {
      const pictures = [
        ...document.querySelectorAll<HTMLImageElement>("main img"),
      ];
      for (const image of pictures) image.loading = "eager";
      await Promise.allSettled(pictures.map((image) => image.decode()));
    });
    await page.screenshot({
      path: info.outputPath(name + ".jpg"),
      fullPage: true,
      quality: 78,
    });
  }
  await page.goto("/");
  await page.getByRole("button", { name: "Enter the 3D gallery" }).click();
  await expect(page.locator("#living-gallery canvas")).toBeVisible();
  await page
    .locator(".museum-canvas canvas")
    .screenshot({ path: info.outputPath("gallery.jpg"), quality: 84 });
  if (info.project.name === "desktop") {
    const tablet = await browser.newPage({
      baseURL,
      viewport: { width: 820, height: 1060 },
    });
    await instrument(tablet);
    metrics.tablet = await sample(tablet, "/");
    await tablet.screenshot({
      path: info.outputPath("home-tablet.jpg"),
      fullPage: true,
      quality: 80,
    });
    await tablet.close();
  }
  await info.attach("release-metrics", {
    body: Buffer.from(JSON.stringify(metrics, null, 2)),
    contentType: "application/json",
  });
  console.log(
    `RELEASE_METRICS ${info.project.name} ${JSON.stringify(metrics)}`,
  );
});
