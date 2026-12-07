import AxeBuilder from "@axe-core/playwright";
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

test("AR serves scaled model files and explains camera fallback", async ({
  page,
  request,
}, info) => {
  await page.goto("/shop/low-clay-bowl");
  await page.getByText("View in your space", { exact: true }).click();
  await expect(
    page.getByText(/Camera placement needs an HTTPS preview/),
  ).toBeVisible();
  await expect(page.getByText(/Illustrative model · 18 × 5 cm/)).toBeVisible();
  const response = await request.get("/assets/models/ar/low-clay-bowl.glb");
  expect(response.headers()["content-type"]).toMatch(/model\/gltf-binary/);
  expect((await response.body()).subarray(0, 4).toString()).toEqual("glTF");
  const archive = await request.get("/assets/models/ar/low-clay-bowl.usdz");
  expect(archive.headers()["content-type"]).toMatch(/model\/vnd.usdz\+zip/);
  expect((await archive.body()).readUInt32LE()).toEqual(0x04034b50);
  if (process.env.KARIGAR_CAPTURE_SHELL === "1")
    await page
      .locator(".artwork-placement")
      .screenshot({ path: info.outputPath("ar-entry-and-fallback.png") });
});

test("the pottery room loads on request and supports keyboard navigation", async ({
  page,
}, info) => {
  test.setTimeout(70_000);
  await page.goto("/workshop");
  await expect(page.locator(".workshop-spatial-stage canvas")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Enter the pottery workshop" })
    .click();
  await page
    .getByRole("button", { name: "Potter’s wheel", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Potter’s wheel" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Look right" }).focus();
  await page.keyboard.press("Enter");
  const canvas = page.locator(".workshop-spatial-stage canvas");
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  const config = await canvas.evaluate((element) => ({
    w: (element as HTMLCanvasElement).width,
    h: (element as HTMLCanvasElement).height,
  }));
  expect(config.h).toBeGreaterThanOrEqual(Math.floor(box!.height));
  expect(config.w).toBeGreaterThanOrEqual(Math.floor(box!.width));
  await page
    .getByText("Transcript and listening settings", { exact: true })
    .first()
    .click();
  await expect(
    page.getByText(/Its broad foot keeps the bowl steady/).first(),
  ).toBeVisible();
  if (process.env.KARIGAR_CAPTURE_SHELL === "1") {
    await canvas.screenshot({
      path: info.outputPath("immersive-workshop.png"),
    });
    await page.screenshot({
      path: info.outputPath("workshop-audio-controls.png"),
      fullPage: true,
    });
  }
  await page.getByRole("button", { name: "Exit the room" }).click();
  await expect(
    page.getByRole("button", { name: "Enter the pottery workshop" }),
  ).toBeFocused();
  await expect(canvas).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Wheel and clay", exact: true }),
  ).toBeVisible();
});

test("the immersive workshop keeps accessible studies when WebGL is unavailable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value(type: string, options?: unknown) {
        if (type === "webgl2") return null;
        return Reflect.apply(getContext, this, [type, options]);
      },
    });
  });
  await page.goto("/workshop");
  await page
    .getByRole("button", { name: "Enter the pottery workshop" })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "spatial view is unavailable",
  );
  await expect(
    page.getByRole("heading", { name: "Wheel and clay" }),
  ).toBeVisible();
});

test("audio guide progress, speed, pause and restart follow installed voice events", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const synth = window.speechSynthesis;
    const history: number[] = [];
    Object.defineProperty(window, "karigarGuideRates", { value: history });
    Object.defineProperties(synth, {
      getVoices: {
        value: () => [
          {
            name: "Fixture speaker",
            localService: true,
            lang: "en-IN",
            voiceURI: "fixture",
            default: true,
          },
        ],
      },
      cancel: { value: () => null },
      pause: { value: () => null },
      resume: { value: () => null },
      speak: {
        value: (speech: SpeechSynthesisUtterance) => {
          history.push(speech.rate);
          queueMicrotask(() =>
            speech.onboundary?.(
              Object.assign(new Event("boundary"), {
                charIndex: 12,
              }) as SpeechSynthesisEvent,
            ),
          );
        },
      },
    });
    // Keep the browser event contract without enqueuing actual audio.
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        rate = 1;
      },
    });
  });
  await page.goto("/shop/fluted-planter");
  await page
    .getByText("Transcript and listening settings", { exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Speed on next play" })
    .selectOption("1.25");
  await page
    .getByRole("button", { name: "Listen to this artwork", exact: true })
    .focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("progressbar", { name: "Narration progress" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Pause narration" }).click();
  await page.getByRole("button", { name: "Resume narration" }).click();
  await page.getByRole("button", { name: "Restart", exact: true }).click();
  expect(
    await page.evaluate(() => Reflect.get(window, "karigarGuideRates")),
  ).toEqual([1.25, 1.25]);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Listen to this artwork", exact: true }),
  ).toBeVisible();
});

test("security response headers preserve private status and media handling", async ({
  request,
}) => {
  const status = await request.get("/api/health");
  expect(status.ok()).toBeTruthy();
  expect(await status.json()).toEqual({ status: "ready" });
  expect(status.headers()["x-content-type-options"]).toBe("nosniff");
  expect(status.headers()["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  const restricted = await request.get("/story-review/invalid");
  expect(restricted.status()).toBe(404);
  expect(restricted.headers()["referrer-policy"]).toBe("no-referrer");
  expect(restricted.headers()["x-robots-tag"]).toBe("noindex, nofollow");
});

test("semantic discovery returns typed, real local-model results", async ({
  page,
}, info) => {
  test.skip(
    process.env.KARIGAR_SEMANTIC_BROWSER !== "1",
    "Requires the downloaded local E5 model and a separately indexed fixture.",
  );
  await page.goto(
    "/search?q=Handmade%20blue%20ceramics%20for%20my%20living%20room&mode=related&type=artwork",
  );
  await expect(page.getByRole("status")).toContainText(
    "related results from the local language model",
  );
  await expect(page.locator('a[href="/shop/blue-earth-vase"]')).toBeVisible();
  await expect(page.getByRole("heading", { name: "Artisans" })).toHaveCount(0);
  if (process.env.KARIGAR_CAPTURE_SHELL === "1")
    await page.screenshot({
      path: info.outputPath("semantic-results.png"),
      fullPage: true,
    });
});

test("WCAG automated sweep of public pages and the four roles", async ({
  page,
}, info) => {
  test.skip(
    process.env.KARIGAR_ACCESSIBILITY_SWEEP !== "1",
    "Enable the route audit explicitly for its detailed report.",
  );
  test.setTimeout(150_000);
  const findings: {
    path: string;
    violations: { id: string; targets: unknown[] }[];
  }[] = [];
  async function audit(path: string) {
    await page.goto(path);
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    findings.push({
      path,
      violations: result.violations.map(({ id, impact, nodes }) => ({
        id,
        impact,
        targets: nodes.map((node) => node.target),
      })),
    });
  }
  for (const path of [
    "/",
    "/explore",
    "/explore/clay-and-light",
    "/shop",
    "/shop/fluted-planter",
    "/makers/courtyard-clay",
    "/search?q=clay",
    "/workshop",
    "/sign-in",
    "/register",
    "/recover",
  ])
    await audit(path);
  for (const [alias, root] of [
    ["buyer", "buyer"],
    ["artisan", "studio"],
    ["coordinator", "coordinator"],
    ["admin", "admin"],
  ]) {
    await page.context().clearCookies();
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill(alias + "@karigar.test");
    await page
      .getByLabel("Password", { exact: true })
      .fill("karigar-fixture-only-29");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL("/");
    await audit("/" + root);
    if (root === "buyer") {
      for (const path of [
        "/buyer/messages",
        "/shop/low-clay-bowl/checkout",
        "/shop/fluted-planter/configure",
        "/commission/new?listing=woven-wall-study",
      ])
        await audit(path);
    }
  }
  await info.attach("axe-route-audit", {
    body: JSON.stringify(findings, null, 2),
    contentType: "application/json",
  });
  expect(findings).toHaveLength(19);
  expect(findings.filter(({ violations }) => violations.length)).toEqual([]);
});

test("public layouts, guided device acceptance and keyboard fit representative widths", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "One test traverses nine viewport widths.",
  );
  test.setTimeout(70_000);
  for (const width of [320, 360, 390, 414, 768, 820, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: width < 650 ? 750 : 900 });
    for (const path of [
      "/",
      "/explore",
      "/shop",
      "/workshop",
      "/device-check",
    ]) {
      await page.goto(path);
      const extent = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect(extent, `${path} at ${width}px`).toBeLessThanOrEqual(width);
    }
  }
  await page.setViewportSize({ width: 820, height: 540 });
  await page.goto("/device-check");
  await page.getByRole("button", { name: "हिन्दी" }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: "उपकरण की जाँच" }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await page.goto("/device-check");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: /मुख्य सामग्री|सामग्री पर/ }),
  ).toBeFocused();
  if (process.env.KARIGAR_CAPTURE_SHELL === "1")
    await page.screenshot({
      path: info.outputPath("device-check-hindi-tablet.png"),
      fullPage: true,
    });
});
