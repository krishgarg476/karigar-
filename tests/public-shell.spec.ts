import { expect, test } from "@playwright/test";
import { publicSections } from "../src/lib/routes";

test.beforeEach(async ({ page, context, baseURL }) => {
  const url = baseURL ?? "http://127.0.0.1:3100";
  await context.addCookies([
    { name: "karigar_landing_seen_v1", value: "1", url },
  ]);
  await page.addInitScript(() => {
    window.localStorage.setItem("karigar_landing_seen_v1", "1");
  });
});

test("anonymous visitors can navigate the public shell", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await expect(page).toHaveTitle("KARIGAR");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Every piece begins with a pair of hands.",
  );
  await expect(
    page.getByText("Project preview · Illustrative collection"),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);

  if (process.env.KARIGAR_CAPTURE_SHELL === "1") {
    await page.screenshot({
      path: testInfo.outputPath("home.png"),
      fullPage: true,
    });
  }

  const mainNav = page.getByRole("navigation", { name: "Main navigation" });
  await mainNav.getByRole("link", { name: "Meet the Makers" }).click();
  await expect(page).toHaveURL("/makers");
  await expect(
    mainNav.getByRole("link", { name: "Meet the Makers" }),
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("heading", { name: "Meet the Makers", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Search", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Search", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Account", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Sign in", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await page.getByRole("link", { name: "Karigar home" }).click();
  await expect(page).toHaveURL("/");
});

test("Hindi persists across navigation and reload", async ({
  page,
  context,
}, testInfo) => {
  await context.addCookies([
    {
      name: "karigar_locale",
      value: "unsupported",
      url: "http://127.0.0.1:3100",
    },
  ]);
  await page.goto("/shop");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.getByRole("button", { name: "हिन्दी" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page).toHaveURL("/shop");
  await expect(page).toHaveTitle("दुकान | KARIGAR");
  await expect(page.getByRole("heading", { name: "दुकान" })).toBeVisible();
  if (process.env.KARIGAR_CAPTURE_SHELL === "1") {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: testInfo.outputPath("shop-hi.png"),
      fullPage: true,
    });
  }
  await page.getByRole("link", { name: "गोपनीयता" }).click();
  await expect(page).toHaveURL("/privacy");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "hi");
  await expect(page.getByRole("button", { name: "हिन्दी" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByText("नीति का मसौदा")).toBeVisible();
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "Privacy" })).toBeVisible();
});

test("keyboard users can skip to the main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Explore stories", exact: true }),
  ).toBeFocused();
});

test("public sections and account pages remain reachable without a session", async ({
  request,
}, testInfo) => {
  test.skip(
    testInfo.project.name === "mobile",
    "The HTTP route inventory is viewport-independent.",
  );

  for (const section of publicSections) {
    const response = await request.get(`/${section}`);
    expect(response.status(), section).toBe(200);
    const label = ["sign-in", "register", "recover"].includes(section)
      ? "Email"
      : section === "privacy" || section === "terms"
        ? "Draft policy"
        : "Project preview";
    expect(await response.text()).toContain(label);
  }

  for (const path of ["/commission/new", "/story-review/sample", "/unknown"]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(404);
  }
});
