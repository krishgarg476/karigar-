import { expect, test, type Page } from "@playwright/test";

test("DAT-03 accepts a pending local recovery link exactly once", async ({
  page,
}, info) => {
  const path = process.env.KARIGAR_TEST_RESET;
  test.skip(
    info.project.name !== "desktop" || !path,
    "Requires a pending local recovery link.",
  );
  await page.goto("/recover");
  await page.getByLabel("Email").fill("unknown-recovery@karigar.test");
  await page.getByRole("button", { name: "Request recovery" }).click();
  await expect(page.getByRole("status")).toContainText("local recovery inbox");
  await page.goto(path!);
  await page
    .getByLabel("Password", { exact: true })
    .fill("browser-recovery-password");
  await page.getByRole("button", { name: "Set a new password" }).click();
  await expect(
    page.getByText("Password updated. Sign in with your new password."),
  ).toBeVisible();
  await page.goto(path!);
  await page
    .getByLabel("Password", { exact: true })
    .fill("attempted-second-password");
  await page.getByRole("button", { name: "Set a new password" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "This recovery link could not be used",
  );
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill("reader@karigar.test");
  await page.getByLabel("Password").fill("browser-recovery-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL("/");
});

async function signIn(page: Page, name: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(name + "@karigar.test");
  await page.getByLabel("Password").fill("karigar-fixture-only-29");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL("/");
}

test("checkout resumes after a failed sign-in and a fresh buyer registration", async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(65_000);
  const checkout = "/shop/low-clay-bowl/checkout";
  const email = "return-qa-" + crypto.randomUUID() + "@karigar.test";
  const signup = await browser.newPage({ baseURL });
  try {
    await signup.goto("/register");
    await signup.getByLabel("Name").fill("Return QA Buyer");
    await signup.getByLabel("Email").fill(email);
    await signup.getByLabel("Password").fill("karigar-fixture-only-29");
    await signup.getByRole("button", { name: "Create an account" }).click();
    await expect(signup).toHaveURL("/");
  } finally {
    await signup.close();
  }
  await page.goto(checkout);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("incorrect-fixture-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/sign-in\?status=invalid&next=/);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("karigar-fixture-only-29");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(checkout);

  const fresh = await browser.newPage({ baseURL });
  try {
    await fresh.goto("/commission/new?listing=woven-wall-study");
    await fresh.locator('.account-links a[href^="/register"]').click();
    await fresh.getByLabel("Name").fill("Checkout QA Buyer");
    await fresh
      .getByLabel("Email")
      .fill("checkout-qa-" + crypto.randomUUID() + "@karigar.test");
    await fresh.getByLabel("Password").fill("karigar-fixture-only-29");
    await fresh.getByRole("button", { name: "Create an account" }).click();
    await expect(fresh).toHaveURL("/commission/new?listing=woven-wall-study");
  } finally {
    await fresh.close();
  }
});

test("account forms ignore an external checkout return URL", async ({
  page,
}) => {
  await page.goto(
    "/sign-in?next=" + encodeURIComponent("//example.test/checkout"),
  );
  await page.getByLabel("Email").fill("buyer@karigar.test");
  await page.getByLabel("Password").fill("karigar-fixture-only-29");
  await page.locator("form.access-form").evaluate((form) => {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = "next";
    input.value = "//example.test/checkout";
    form.append(input);
  });
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL("/");
});

test("DAT-03/04 registration returns home and starts a buyer session", async ({
  page,
}, info) => {
  await page.goto("/register");
  if (process.env.KARIGAR_CAPTURE_SHELL === "1") {
    await page.screenshot({
      path: info.outputPath("registration.png"),
      fullPage: true,
    });
  }
  await page.getByLabel("Name").fill("New demo buyer");
  await page
    .getByLabel("Email")
    .fill("new-" + info.project.name + "-" + Date.now() + "@karigar.test");
  await page.getByLabel("Mobile").fill("0000000001");
  await page
    .getByLabel("Password", { exact: true })
    .fill("new-demo-buyer-password");
  await page.locator("form.access-form").evaluate((form) => {
    const role = document.createElement("input");
    role.type = "hidden";
    role.name = "role";
    role.value = "admin";
    form.append(role);
  });
  await page.getByRole("button", { name: "Create an account" }).click();
  await expect(page).toHaveURL("/");
  await page.getByRole("link", { name: "Account", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Buyer workspace" }),
  ).toBeVisible();
  await expect(page.getByText("New demo buyer")).toBeVisible();
  await expect(page.getByText("A window of cloth")).toHaveCount(0);
  const forbidden = await page.goto("/admin");
  expect(forbidden?.status()).toBe(404);
});

for (const [role, path, heading] of [
  ["buyer", "/buyer", "Buyer workspace"],
  ["artisan", "/studio", "Artisan Studio"],
  ["coordinator", "/coordinator", "Coordinator workspace"],
  ["admin", "/admin", "Central Admin"],
] as const) {
  test(
    "DAT-04/05/06 " + role + " opens only its account workspace",
    async ({ page }, info) => {
      test.skip(
        info.project.name !== "desktop",
        "Role policies are viewport-independent.",
      );
      await signIn(page, role);
      const link = page.getByRole("link", { name: "Account", exact: true });
      await expect(link).toHaveAttribute("href", path);
      await link.click();
      await expect(page.getByRole("heading", { name: heading })).toBeVisible();
      if (role === "coordinator" || role === "artisan") {
        await expect(page.getByText("Courtyard Clay")).toBeVisible();
        await expect(page.getByText("River Loom", { exact: true })).toHaveCount(
          0,
        );
      }
      if (role === "admin")
        await expect(
          page.getByText("River Loom", { exact: true }).first(),
        ).toBeVisible();
      if (role === "buyer")
        await expect(page.getByText("A window of cloth")).toBeVisible();
      const asset = await page.request.get("/api/media/clay-reference");
      expect(asset.status()).toBe(role === "buyer" ? 404 : 200);
      await page.getByRole("button", { name: "Sign out" }).click();
      await expect(page).toHaveURL("/");
      await page.goto(path);
      await expect(page).toHaveURL("/sign-in");
    },
  );
}

test("DAT-07/09 anonymous API returns only published demo projections and media", async ({
  request,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "HTTP coverage is viewport-independent.",
  );
  const response = await request.get("/api/catalogue");
  expect(response.ok()).toBeTruthy();
  expect(await response.text()).not.toMatch(
    /DEMO-PRIVATE|password_hash|payout_reference|private_contact_lead/,
  );
  const { listings } = await response.json();
  expect(listings).toHaveLength(4);
  const picture = await request.get("/api/media/thread-study");
  expect(picture.headers()["content-type"]).toBe("image/png");
  expect((await request.get("/api/media/clay-reference")).status()).toBe(404);
  expect((await request.get("/api/media/review-study")).status()).toBe(404);
});

test("DAT-08 private review limits disclosure and records a correction", async ({
  page,
}, info) => {
  test.skip(
    info.project.name !== "desktop" || !process.env.KARIGAR_TEST_REVIEW,
    "Requires a locally issued review link.",
  );
  const path = process.env.KARIGAR_TEST_REVIEW!;
  const response = await page.goto(path);
  expect(response?.headers()["referrer-policy"]).toBe("no-referrer");
  await expect(
    page.getByRole("heading", { name: "A window of cloth" }),
  ).toBeVisible();
  expect((await page.request.get(path + "/media/review-study")).status()).toBe(
    200,
  );
  expect(
    (await page.request.get(path + "/media/clay-reference")).status(),
  ).toBe(404);
  await page
    .getByLabel("Details")
    .fill("Please correct the demonstration caption.");
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(
    page.getByText("Your request was recorded for review."),
  ).toBeVisible();
  await page.goto("/studio");
  await expect(page).toHaveURL("/sign-in");
});
