import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("first-time visitor sees the cinematic landing page, records state, and enters Karigar", async ({
  page,
}, info) => {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const failedLandingAssets: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("response", (response) => {
    if (response.url().includes("/landing/") && response.status() >= 400) {
      failedLandingAssets.push(`${response.status()} ${response.url()}`);
    }
  });

  await page.goto("/");
  await expect(page).toHaveURL("/landing");

  // First-visit marker is recorded once landing mounts
  await expect
    .poll(() =>
      page.evaluate(() =>
        window.localStorage.getItem("karigar_landing_seen_v1"),
      ),
    )
    .toBe("1");

  await expect(
    page.getByRole("heading", { level: 1, name: "Karigar" }),
  ).toBeVisible();
  await expect(
    page.getByText("Behind every craft, there is a story."),
  ).toBeVisible();

  // Wait for fonts & canvas opening frame
  await page.evaluate(() => document.fonts.ready);
  if (info.project.name === "desktop") {
    const canvas = page.locator("#hero-story canvas");
    await expect(canvas).toBeVisible();
  }

  // Zero horizontal overflow
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);

  if (process.env.KARIGAR_CAPTURE_LANDING === "1") {
    await page.waitForTimeout(600);
    await page.screenshot({
      path: info.outputPath("landing-hero.png"),
    });
  }

  // Navbar adapts contrast when scrolled
  const nav = page.locator(".karigar-landing-nav");
  await expect(nav).toHaveAttribute("data-scrolled", "false");
  await page.locator("#philosophy").scrollIntoViewIfNeeded();
  await expect(nav).toHaveAttribute("data-scrolled", "true");

  if (process.env.KARIGAR_CAPTURE_LANDING === "1") {
    await page.waitForTimeout(400);
    await page.screenshot({
      path: info.outputPath("landing-philosophy.png"),
    });
  }

  // Scroll through Craft Discovery and Closing CTA so lazy images load cleanly
  await page.locator("#statement").scrollIntoViewIfNeeded();
  if (process.env.KARIGAR_CAPTURE_LANDING === "1") {
    await page.waitForTimeout(400);
    await page.screenshot({
      path: info.outputPath("landing-collage.png"),
    });
  }
  await page.locator("#crafts").scrollIntoViewIfNeeded();
  if (process.env.KARIGAR_CAPTURE_LANDING === "1") {
    await page.waitForTimeout(400);
    await page.screenshot({
      path: info.outputPath("landing-crafts.png"),
    });
  }
  await page.locator("footer").scrollIntoViewIfNeeded();
  if (process.env.KARIGAR_CAPTURE_LANDING === "1") {
    await page.waitForTimeout(400);
    await page.screenshot({
      path: info.outputPath("landing-closing.png"),
    });
  }

  // All rendered images in landing loaded cleanly
  await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll<HTMLImageElement>("main img")];
    for (const img of imgs) img.loading = "eager";
    await Promise.allSettled(imgs.map((img) => img.decode()));
  });
  const imgStates = await page.locator("main img").evaluateAll((imgs) =>
    imgs.map((img) => ({
      src:
        (img as HTMLImageElement).currentSrc || (img as HTMLImageElement).src,
      complete: (img as HTMLImageElement).complete,
      naturalWidth: (img as HTMLImageElement).naturalWidth,
    })),
  );
  for (const state of imgStates) {
    expect(state.complete, state.src).toBe(true);
    expect(state.naturalWidth, state.src).toBeGreaterThan(0);
  }

  // Transition cleanly into the main application via closing CTA
  await page
    .locator("footer")
    .getByRole("link", { name: "Explore Karigar →" })
    .click();
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Every piece begins with a pair of hands.",
    }),
  ).toBeVisible();

  if (process.env.KARIGAR_CAPTURE_LANDING === "1") {
    await page.waitForTimeout(900);
    await page.screenshot({
      path: info.outputPath("app-after-transition.png"),
    });
  }

  // Browser back returns to /landing cleanly; explicit revisit is not blocked
  await page.goBack();
  await expect(page).toHaveURL("/landing");
  await expect(
    page.getByRole("heading", { level: 1, name: "Karigar" }),
  ).toBeVisible();

  expect(failedLandingAssets).toEqual([]);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});

test("returning visitor skips landing and loads zero landing assets on /", async ({
  page,
  context,
  baseURL,
}) => {
  const url = baseURL ?? "http://127.0.0.1:3100";
  await context.addCookies([
    { name: "karigar_landing_seen_v1", value: "1", url },
  ]);
  await page.addInitScript(() => {
    window.localStorage.setItem("karigar_landing_seen_v1", "1");
  });

  const landingRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/landing/")) {
      landingRequests.push(request.url());
    }
  });

  await page.goto("/");
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Every piece begins with a pair of hands.",
    }),
  ).toBeVisible();
  expect(landingRequests).toEqual([]);

  // Discreet footer link allows manual revisit of the introductory experience
  await page.getByRole("link", { name: "Our Story" }).click();
  await expect(page).toHaveURL("/landing");
  await expect(
    page.getByRole("heading", { level: 1, name: "Karigar" }),
  ).toBeVisible();
});

test("navbar destinations, Skip Intro, and mobile drawer work without blocking deep links", async ({
  page,
}, info) => {
  // Deep link to /shop is NOT intercepted on first visit
  await page.goto("/shop");
  await expect(page).toHaveURL("/shop");
  await expect(
    page.getByRole("heading", { level: 1, name: "Shop", exact: true }),
  ).toBeVisible();

  // Visiting /landing directly gives full functional navigation
  await page.goto("/landing");
  await page
    .locator("#hero-story")
    .getByRole("link", { name: "Skip Intro →" })
    .click();
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Every piece begins with a pair of hands.",
    }),
  ).toBeVisible();

  // Check navbar navigation into /explore
  await page.goto("/landing");
  if (info.project.name === "mobile") {
    const toggle = page.getByRole("button", { name: "Open menu" });
    await toggle.click();
    await expect(page.locator("#karigar-landing-mobile-menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#karigar-landing-mobile-menu")).toBeHidden();
    await expect(toggle).toBeFocused();
    await toggle.click();
    await page
      .locator("#karigar-landing-mobile-menu")
      .getByRole("link", { name: "Explore" })
      .click();
  } else {
    await page
      .getByRole("navigation", { name: "Landing navigation" })
      .getByRole("link", { name: "Explore" })
      .click();
  }
  await expect(page).toHaveURL("/explore");
  await expect(
    page.getByRole("heading", { level: 1, name: "Explore", exact: true }),
  ).toBeVisible();
});

test("reduced motion loads only opening frame and unavailable storage never loops", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "mobile",
    "Mobile project emulates prefers-reduced-motion: reduce.",
  );

  const requestedFrames: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/landing/frames/")) {
      requestedFrames.push(request.url());
    }
  });

  await page.goto("/landing");
  await expect(
    page.getByRole("heading", { level: 1, name: "Karigar" }),
  ).toBeVisible();
  await page.waitForTimeout(500);
  expect(requestedFrames.length).toBeLessThanOrEqual(2);

  // Simulate unavailable localStorage and confirm no redirect loop when entering /
  await page.addInitScript(() => {
    const throwingStorage = {
      getItem: () => {
        throw new DOMException("Blocked", "SecurityError");
      },
      setItem: () => {
        throw new DOMException("Blocked", "SecurityError");
      },
      removeItem: () => {},
      clear: () => {},
      key: () => null,
      length: 0,
    };
    Object.defineProperty(window, "localStorage", {
      value: throwingStorage,
      configurable: true,
    });
  });

  await page.goto("/");
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Every piece begins with a pair of hands.",
    }),
  ).toBeVisible();
});

test("clearing localStorage re-enables first-visit landing experience", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page).toHaveURL("/landing");
  await page
    .locator("#hero-story")
    .getByRole("link", { name: "Skip Intro →" })
    .click();
  await expect(page).toHaveURL("/");

  // Returning visit shows app
  await page.reload();
  await expect(page).toHaveURL("/");

  // Clearing localStorage re-triggers first-visit detection
  await page.evaluate(() => {
    window.localStorage.removeItem("karigar_landing_seen_v1");
  });
  await page.goto("/");
  await expect(page).toHaveURL("/landing");
});

test("landing page passes WCAG AA accessibility checks and fits tablet width", async ({
  page,
}, info) => {
  if (info.project.name === "desktop") {
    await page.setViewportSize({ width: 820, height: 1060 });
  }
  await page.goto("/landing");
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);

  const axe = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(axe.violations).toEqual([]);

  // Check keyboard focus reaches navbar links & Skip Intro
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Karigar home" })).toBeFocused();
});
