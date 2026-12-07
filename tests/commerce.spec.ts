import { randomUUID } from "node:crypto";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

test.use({ actionTimeout: 12_000 });

async function login(page: Page, alias: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(alias + "@karigar.test");
  await page.getByLabel("Password").fill("karigar-fixture-only-29");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL("/");
}

async function screenshot(page: Page, info: TestInfo, name: string) {
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  if (process.env.KARIGAR_CAPTURE_SHELL === "1") {
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({
      path: info.outputPath(name + ".png"),
      fullPage: true,
    });
  }
}

async function reviewed(page: Page, button: string) {
  await page.getByRole("checkbox", { name: /I’ve reviewed/ }).check();
  await page.getByRole("button", { name: button }).click();
  await expect(page).toHaveURL(/\/orders\//);
}

async function pay(page: Page) {
  await page
    .getByRole("checkbox", { name: /I accept the order terms/ })
    .check();
  await page
    .getByRole("button", { name: "Simulate payment", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Accepted terms" }),
  ).toBeVisible();
}

test("Commerce: store checkout release, payment, admin fulfilment and Buyer Help", async ({
  page,
  browser,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "The store sale is performed once on the persistent test fixture.",
  );
  test.setTimeout(90000);
  await login(page, "buyer");
  await page.goto("/shop/low-clay-bowl/checkout");
  await expect(
    page.getByText("Confirmed store custody", { exact: true }),
  ).toBeVisible();
  await screenshot(page, info, "bowl-checkout");
  await reviewed(page, "Reserve for checkout");
  const reservedOrder = page.url();
  await page.goto("/shop/low-clay-bowl/checkout");
  await expect(page).toHaveURL(reservedOrder);
  await page
    .getByRole("link", { name: "Continue to simulated payment" })
    .click();
  await expect(page).toHaveURL(reservedOrder + "#order-payment");
  await page
    .getByRole("checkbox", { name: /I accept the order terms/ })
    .check();
  await page.getByLabel("Payment simulation").selectOption("decline");
  await page
    .getByRole("button", { name: "Simulate payment", exact: true })
    .click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "simulated payment was declined",
  );
  await page.goto("/shop/low-clay-bowl/checkout");
  await reviewed(page, "Reserve for checkout");
  const order = page.url();
  await pay(page);
  const admin = await browser.newPage();
  await login(admin, "admin");
  await admin.goto("/admin");
  await expect(
    admin.getByRole("link", {
      name: /Low clay bowl.*Simulated payment accepted/,
    }),
  ).toBeVisible();
  await admin.goto(order);
  for (const button of [
    "Start preparation",
    "Record packing",
    "Simulate dispatch",
    "Simulate delivery",
  ]) {
    await admin.getByRole("button", { name: button }).click();
    await expect(admin.getByRole("status")).toContainText("Order updated.");
  }
  await expect(admin.getByText(/Simulated maker payout/)).toBeVisible();
  await admin.close();
  await page.goto(order);
  await page.getByRole("link", { name: "Get help with this order" }).click();
  await page
    .getByLabel("Describe the issue")
    .fill("Fictional browser test case");
  await page.getByRole("button", { name: "Open Help case" }).click();
  await expect(page.getByText(/Case recorded/)).toBeVisible();
  await expect(page.getByText(/Simulated maker payout/)).toHaveCount(0);
  await page.goto("/buyer");
  await expect(
    page.getByRole("link", { name: /Low clay bowl.*Delivered/ }),
  ).toBeVisible();
});

test("Commerce: Border cloth needs its own maker before payment", async ({
  page,
  browser,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "The exact piece is claimed once on the persistent test fixture.",
  );
  test.setTimeout(90000);
  await login(page, "buyer");
  await page.goto("/shop/border-cloth/request");
  await reviewed(page, "Send request to maker");
  const order = page.url();
  await expect(
    page.getByRole("button", { name: "Simulate payment" }),
  ).toHaveCount(0);
  const maker = await browser.newPage();
  await login(maker, "river-artisan");
  await maker.goto("/studio");
  await expect(
    maker.getByRole("link", { name: /Border cloth.*Waiting for maker/ }),
  ).toBeVisible();
  await maker.goto(order);
  await maker
    .getByRole("button", { name: "Decline request", exact: true })
    .click();
  await expect(maker.getByText(/Declined by maker/)).toBeVisible();
  await page.goto(order);
  await expect(
    page.getByRole("button", { name: "Simulate payment" }),
  ).toHaveCount(0);
  await page.goto("/shop/border-cloth/request");
  await reviewed(page, "Send request to maker");
  await maker.goto(page.url());
  await maker
    .getByRole("button", { name: "Confirm availability", exact: true })
    .click();
  await expect(maker.getByText(/Invited to pay/)).toBeVisible();
  await maker.close();
  await page.reload();
  await pay(page);
});

test("Commerce: planter configuration review, written and telephone request, and revision", async ({
  page,
  browser,
}, info) => {
  test.setTimeout(90000);
  await login(page, "buyer");
  await page.goto("/shop/fluted-planter/configure");
  await expect(
    page.getByRole("img", { name: /Fluted terracotta planter/ }),
  ).toBeVisible();
  await page.getByRole("radio", { name: /Large/ }).check();
  await page.getByRole("radio", { name: /Hand burnished/ }).check();
  await expect(
    page.getByRole("button", { name: "Review configuration" }),
  ).toBeDisabled();
  await page.getByRole("radio", { name: /Natural terracotta/ }).check();
  await expect(page.getByText("₹3,660", { exact: true })).toBeVisible();
  await screenshot(page, info, "planter-configurator");
  await page.getByRole("button", { name: "Review configuration" }).click();
  await expect(
    page.getByRole("heading", { name: "Review configuration" }),
  ).toBeVisible();
  await expect(
    page.getByText("Large · 19 × 22 cm", { exact: true }),
  ).toBeVisible();
  await screenshot(page, info, "planter-review");
  await reviewed(page, "Send request to maker");
  const order = page.url();
  await expect(
    page.getByText(/Written request and telephone simulation queued/),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Simulate payment" }),
  ).toHaveCount(0);
  const maker = await browser.newPage();
  await login(maker, "artisan");
  await maker.goto(order);
  await maker
    .getByRole("button", { name: "Confirm capacity", exact: true })
    .click();
  await expect(maker.getByText(/Invited to pay/)).toBeVisible();
  await page.reload();
  await pay(page);
  await page.getByLabel("Size", { exact: true }).selectOption("compact");
  await page
    .getByRole("button", { name: "Request configuration change" })
    .click();
  await expect(page.getByText("Awaiting maker approval")).toBeVisible();
  await maker.goto(order);
  await maker.getByRole("button", { name: "Approve proposed change" }).click();
  await expect(maker.getByText(/awaiting buyer acceptance/)).toBeVisible();
  await maker.close();
  await page.reload();
  await page.getByRole("button", { name: "Accept revised terms" }).click();
  await expect(page.getByText(/Revision 2/)).toBeVisible();
  await screenshot(page, info, "planter-order");
});

test("Development database: register buyer and release a store checkout", async ({
  page,
}, info) => {
  test.skip(
    process.env.KARIGAR_COMMERCE_ACTUAL !== "1" ||
      info.project.name !== "desktop",
    "Runs explicitly against the actual local demo database.",
  );
  await page.goto("/register");
  await page.getByLabel("Name").fill("Commerce verification buyer");
  await page
    .getByLabel("Email")
    .fill("commerce-" + randomUUID() + "@karigar.test");
  await page.getByLabel("Password", { exact: true }).fill(randomUUID());
  await page
    .getByRole("button", { name: "Create an account", exact: true })
    .click();
  await expect(page).toHaveURL("/");
  await page.goto("/shop/low-clay-bowl/checkout");
  await reviewed(page, "Reserve for checkout");
  await page.getByRole("button", { name: "Release reservation" }).click();
  await expect(
    page.getByText("Released", { exact: false }).first(),
  ).toBeVisible();
  await page.goto("/shop/low-clay-bowl/checkout");
  await expect(
    page.getByRole("button", { name: "Reserve for checkout" }),
  ).toBeVisible();
});
