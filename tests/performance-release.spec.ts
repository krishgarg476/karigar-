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

test("QA-07 production browser diagnostics for public and private routes", async ({
  page,
  context,
}, info) => {
  test.skip(
    process.env.KARIGAR_MEASURE_RELEASE !== "1",
    "Enable explicit CDP throttling and metrics capture.",
  );
  test.setTimeout(200_000);
  page.setDefaultTimeout(8500);
  const mobile = info.project.name === "mobile";
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: mobile ? 80 : 25,
    downloadThroughput: (mobile ? 4 : 18) * 125000,
    uploadThroughput: (mobile ? 1.5 : 8) * 125000,
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: mobile ? 4 : 1 });
  await page.addInitScript(() => {
    const sample = {
      lcp: 0,
      cls: 0,
      longTasks: [] as { start: number; duration: number }[],
      interactions: [] as number[],
    };
    Object.defineProperty(window, "karigarLabSample", { value: sample });
    type Observed = PerformanceEntry & {
      hadRecentInput?: boolean;
      value?: number;
      interactionId?: number;
    };
    function watch(type: string, callback: (entry: Observed) => void) {
      if (!PerformanceObserver.supportedEntryTypes.includes(type)) return;
      new PerformanceObserver((list) =>
        list.getEntries().forEach(callback),
      ).observe({
        type,
        buffered: true,
        ...(type === "event" && { durationThreshold: 16 }),
      });
    }
    watch("largest-contentful-paint", (entry) => {
      sample.lcp = entry.startTime;
    });
    watch("layout-shift", (entry) => {
      if (!entry.hadRecentInput) sample.cls += entry.value ?? 0;
    });
    watch("longtask", (entry) =>
      sample.longTasks.push({
        start: entry.startTime,
        duration: entry.duration,
      }),
    );
    watch("event", (entry) => {
      if (entry.interactionId) sample.interactions.push(entry.duration);
    });
  });
  const evidence: unknown[] = [];
  async function capture(
    path: string,
    cache: "cold" | "warm",
    interaction?: () => Promise<unknown>,
  ) {
    await cdp.send("Network.setCacheDisabled", {
      cacheDisabled: cache === "cold",
    });
    const response = await page.goto(path, { waitUntil: "domcontentloaded" });
    await page.evaluate(() =>
      Promise.race([
        document.fonts.ready.then(() => true),
        new Promise<boolean>((resolve) =>
          setTimeout(() => resolve(false), 1500),
        ),
      ]),
    );
    await page.waitForFunction(
      () =>
        performance
          .getEntriesByType("paint")
          .some((entry) => entry.name === "first-contentful-paint"),
      {},
      { polling: 100, timeout: 8000 },
    );
    if (interaction) await interaction();
    const runtime = await page.evaluate(async () => {
      await new Promise<void>((resolve) => setTimeout(resolve, 180));
      const resources = performance.getEntriesByType(
        "resource",
      ) as PerformanceResourceTiming[];
      const navigation = performance.getEntriesByType(
        "navigation",
      )[0] as PerformanceNavigationTiming;
      const paint = performance.getEntriesByName("first-contentful-paint")[0]
        .startTime;
      const sample = Reflect.get(window, "karigarLabSample") as {
        lcp: number;
        cls: number;
        longTasks: { start: number; duration: number }[];
        interactions: number[];
      };
      const sum = (filtered: PerformanceResourceTiming[]) =>
        filtered.reduce((total, { transferSize }) => total + transferSize, 0);
      return {
        lcpMs: Math.round(sample.lcp || paint),
        lcpObserved: !!sample.lcp,
        layoutShiftSum: Number(sample.cls.toFixed(4)),
        postPaintBlockingMs: Number(
          sample.longTasks
            .filter((entry) => entry.start >= paint)
            .reduce(
              (total, entry) => total + Math.max(0, entry.duration - 50),
              0,
            )
            .toFixed(1),
        ),
        observedInteractionMs: sample.interactions.length
          ? Math.max(...sample.interactions)
          : null,
        scriptTransfer: sum(
          resources.filter((entry) => /\.js(?:\?|$)/.test(entry.name)),
        ),
        mediaTransfer: sum(
          resources.filter((entry) =>
            /\.(?:webp|png|mp4|usdz|glb)(?:\?|$)/.test(entry.name),
          ),
        ),
        totalTransfer: navigation.transferSize + sum(resources),
        responseMs: Math.round(navigation.responseStart),
      };
    });
    evidence.push({ path, cache, status: response?.status(), ...runtime });
  }
  const publicRoutes = [
    "/",
    "/explore",
    "/shop",
    "/shop/fluted-planter",
    "/makers/courtyard-clay",
    "/search?q=clay",
    "/workshop",
  ];
  for (const path of publicRoutes) await capture(path, "cold");
  for (const path of publicRoutes) await capture(path, "warm");
  await capture("/workshop", "warm", async () => {
    await page
      .getByRole("button", { name: "Enter the pottery workshop" })
      .click();
    await page.getByRole("button", { name: "Look left" }).click();
  });
  await capture("/#living-gallery", "warm", async () => {
    await page.getByRole("button", { name: "Enter the 3D gallery" }).click();
    await page
      .locator("canvas")
      .first()
      .waitFor({ state: "visible", timeout: 5000 })
      .catch(() => null);
  });
  for (const [alias, workspace] of [
    ["buyer", "buyer"],
    ["artisan", "studio"],
    ["coordinator", "coordinator"],
    ["admin", "admin"],
  ]) {
    await context.clearCookies();
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill(alias + "@karigar.test");
    await page
      .getByLabel("Password", { exact: true })
      .fill("karigar-fixture-only-29");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL("/");
    await capture("/" + workspace, "cold");
    if (workspace === "buyer") {
      await capture("/shop/fluted-planter/configure", "cold", async () => {
        await page.getByRole("radio", { name: /Large/ }).check();
      });
      await capture("/buyer/messages", "cold");
      await capture("/buyer/commissions", "cold");
    }
  }
  await info.attach("release-performance", {
    body: JSON.stringify({ mobile, evidence }, null, 2),
    contentType: "application/json",
  });
  expect(evidence).toHaveLength(23);
});
