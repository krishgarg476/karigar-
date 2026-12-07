import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

const roles = [
  [
    "buyer",
    "buyer",
    "Buyer workspace",
    [
      "My Orders",
      "My Commissions",
      "Messages",
      "Saved",
      "My Contributions",
      "Help & Support",
      "Account Settings",
    ],
  ],
  [
    "artisan",
    "studio",
    "Artisan Studio",
    [
      "My Artwork",
      "Orders & Requests",
      "Commission Projects",
      "Messages",
      "My Stories",
      "Availability & Pricing",
      "Earnings & Payouts",
      "Help & Support",
      "Account Settings",
    ],
  ],
  [
    "coordinator",
    "coordinator",
    "Coordinator workspace",
    [
      "Assigned Artisans",
      "Maker Onboarding",
      "Field Visits",
      "Assigned Tasks",
      "Visual Brief Delivery",
      "Activity Records",
    ],
  ],
  [
    "admin",
    "admin",
    "Central Admin",
    [
      "Buyers",
      "Artisans",
      "Maker Listings",
      "Orders",
      "Commissions",
      "Messages",
      "Support & Disputes",
      "Payments & Payouts",
      "Coordinator Management",
      "Reports & Analytics",
      "Settings",
    ],
  ],
] as const;

async function login(page: Page, alias: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(alias + "@karigar.test");
  await page.getByLabel("Password").fill("karigar-fixture-only-29");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL("/");
}

test("Central custody and maker terms enable a new store-held offer", async ({
  page,
  browser,
}, info) => {
  test.skip(info.project.name !== "desktop", "Custody write is covered once.");
  test.setTimeout(70_000);
  await login(page, "artisan");
  const operations = "/operations/makers/courtyard-clay";
  await page.goto(operations);
  await page.getByText("Draft store-held artwork", { exact: true }).click();
  const form = page.locator("details").filter({
    has: page.getByText("Draft store-held artwork", { exact: true }),
  });
  await form.getByLabel("Craft").selectOption("ceramics");
  await form.getByLabel("Artwork title").fill("Squared clay service plate");
  await form.getByLabel("Material").fill("Terracotta");
  await form.getByLabel("Dimensions").fill("22 × 3 cm");
  await form
    .getByLabel("Description")
    .fill("A square clay plate with softened corners and a low rim.");
  await form.getByLabel(/Artwork price/).fill("2100");
  await form
    .getByLabel(/Terms, availability/)
    .fill("Simulated store dispatch follows accepted payment.");
  await form.getByRole("button", { name: "Save listing draft" }).click();
  await page
    .getByText("Squared clay service plate · pending", { exact: true })
    .click();
  await page.getByLabel(/Approve the artwork/).check();
  await page.getByRole("button", { name: "Approve store terms" }).click();
  await expect(
    page.getByText("Waiting for a simulated central custody receipt"),
  ).toBeVisible();

  const admin = await browser.newPage({ baseURL: new URL(page.url()).origin });
  await login(admin, "admin");
  await admin.goto(operations);
  await admin.getByText("Record simulated custody", { exact: true }).click();
  await admin.getByLabel("Public receipt reference").fill("STUDIO-PLATE-01");
  await admin
    .getByLabel("Condition shown at checkout")
    .fill("Received with an intact, shallow rim.");
  await admin
    .getByLabel(/Record simulated receipt of this exact finished piece/)
    .check();
  await admin
    .getByRole("button", { name: "Confirm simulated receipt" })
    .click();
  await expect(
    admin.getByText(/Simulated custody received · STUDIO-PLATE-01/),
  ).toBeVisible();
  await admin.close();
  await page.reload();
  const plate = page.locator("section[id^='listing-']").filter({
    has: page.getByRole("heading", { name: "Squared clay service plate" }),
  });
  await plate.getByRole("button", { name: "Resume approved offer" }).click();
  await expect(plate.getByText("published", { exact: true })).toBeVisible();
  if (process.env.KARIGAR_CAPTURE_SHELL === "1")
    await plate.screenshot({
      path: info.outputPath("received-store-artwork.png"),
    });
  await plate.getByRole("button", { name: "Pause offer" }).click();
  await expect(plate.getByText("paused", { exact: true })).toBeVisible();
});

for (const [alias, path, title, sections] of roles) {
  test(
    "Workspaces: " + alias + " can open every assigned section",
    async ({ page }, info) => {
      test.setTimeout(100_000);
      await login(page, alias);
      await page.goto("/" + path);
      await expect(
        page.getByRole("heading", { name: title, exact: true }),
      ).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(page.viewportSize()!.width);
      if (process.env.KARIGAR_CAPTURE_SHELL === "1") {
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: info.outputPath(path + "-overview.png"),
          fullPage: true,
        });
      }
      for (const name of [...sections, "Notifications"]) {
        await page
          .getByRole("navigation", { name: "Workspace sections" })
          .getByRole("link", { name, exact: true })
          .click();
        await expect(
          page.getByRole("heading", { level: 1, name, exact: true }),
        ).toBeVisible();
      }
      const wrong = alias === "buyer" ? "/admin/buyers" : "/buyer/settings";
      expect((await page.goto(wrong))?.status()).toBe(404);
    },
  );
}

test("Workspaces: one shared case, assignment, visit evidence and maker listing", async ({
  page,
  browser,
}, info) => {
  test.skip(
    info.project.name === "mobile",
    "The shared writes run once. All four navigation suites run on mobile.",
  );
  test.setTimeout(120_000);
  const reference = "Workspace demo " + randomUUID().slice(0, 6);
  await login(page, "buyer");
  await page.goto("/shop/low-clay-bowl");
  const saved = page.getByRole("button", {
    name: "Remove saved artwork",
    exact: true,
  });
  if (!(await saved.isVisible()))
    await page
      .getByRole("button", { name: "Save artwork", exact: true })
      .click();
  await expect(saved).toBeVisible();
  await page.goto("/buyer/saved");
  await expect(
    page.getByRole("link", { name: "Low clay bowl", exact: true }),
  ).toBeVisible();
  await page.goto("/buyer/help");
  await page.getByLabel("Describe the issue").fill(reference);
  await page.getByRole("button", { name: "Open Help case" }).click();
  await expect(page).toHaveURL(/\/cases\//);
  const caseUrl = page.url();
  const admin = await browser.newPage();
  await login(admin, "admin");
  await admin.goto("/admin/support-disputes");
  await admin.getByRole("link", { name: new RegExp(reference) }).click();
  await admin.locator('select[name="priority"]').selectOption("high");
  await admin.locator('select[name="status"]').selectOption("resolved");
  await admin.getByLabel("Next action").fill("Share the packaging guidance");
  await admin.getByLabel("Resolution").fill("Demo case reviewed");
  await admin.getByRole("button", { name: "Save case status" }).click();
  await expect(
    admin.getByText("Resolution · Demo case reviewed"),
  ).toBeVisible();
  await page.goto(caseUrl);
  await expect(page.getByText("Resolution · Demo case reviewed")).toBeVisible();
  await page.goto("/buyer/notifications");
  await expect(
    page.getByRole("link", { name: "Help case updated", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mark all as read" }).click();
  await expect(
    page
      .getByRole("row", { name: /Help case updated/ })
      .first()
      .getByText("read", { exact: true }),
  ).toBeVisible();

  await admin.goto("/admin/coordinator-management");
  const taskForm = admin
    .locator("form")
    .filter({ has: admin.getByRole("button", { name: "Assign field task" }) });
  await taskForm.locator('select[name="maker"]').selectOption("courtyard-clay");
  await taskForm
    .locator('select[name="coordinator"]')
    .selectOption({ label: "Demo Coordinator" });
  await taskForm.getByLabel("Task title").fill(reference);
  await taskForm.getByLabel("Next action").fill("Verify sample packaging");
  await taskForm.getByLabel("Due on").fill("2027-01-05");
  await taskForm.getByRole("button", { name: "Assign field task" }).click();
  await expect(admin).toHaveURL(/\/field-tasks\//);
  const taskUrl = admin.url();
  const outsider = await browser.newPage();
  await login(outsider, "river-coordinator");
  expect((await outsider.goto(taskUrl))?.status()).toBe(404);
  await outsider.close();
  const coordinator = await browser.newPage();
  await login(coordinator, "coordinator");
  await coordinator.goto("/coordinator/tasks");
  await coordinator.getByRole("link", { name: reference, exact: true }).click();
  await coordinator.getByLabel("Visit date").fill("2027-01-05");
  await coordinator.getByLabel("Visit purpose").fill("Fictional packing visit");
  await coordinator
    .getByRole("button", { name: "Schedule field visit" })
    .click();
  await coordinator
    .getByText("2027-01-05 · Fictional packing visit", { exact: true })
    .click();
  await coordinator
    .getByLabel("Visit evidence or follow-up")
    .fill("Sample packaging checked");
  await coordinator
    .getByRole("button", { name: "Record visit outcome" })
    .click();
  await expect(
    coordinator.getByRole("button", { name: "Record visit outcome" }),
  ).toHaveCount(0);
  await coordinator
    .getByLabel("Field evidence image")
    .setInputFiles("database/fixtures/thread-study.png");
  await coordinator
    .getByLabel("Field evidence caption")
    .fill("Fictional visit photograph");
  await coordinator
    .getByRole("button", { name: "Attach field evidence" })
    .click();
  await expect(
    coordinator.getByRole("img", { name: "Fictional visit photograph" }),
  ).toBeVisible();
  await admin.goto(taskUrl);
  await expect(
    admin.getByRole("img", { name: "Fictional visit photograph" }),
  ).toBeVisible();
  await coordinator.goto("/operations/makers/courtyard-clay");
  await coordinator.getByText("Draft a new listing", { exact: true }).click();
  const draft = coordinator.locator("details").filter({
    has: coordinator.getByText("Draft a new listing", { exact: true }),
  });
  await draft.getByLabel("Craft").selectOption("ceramics");
  await draft.getByLabel("Artwork title").fill(reference);
  await draft.getByLabel("Material").fill("Fictional clay");
  await draft.getByLabel("Description").fill("Sample artwork");
  await draft.getByLabel(/Artwork price/).fill("1900");
  await draft.getByLabel(/^Terms/).fill("Demo proceeds INR 1900");
  await draft.getByRole("button", { name: "Save listing draft" }).click();
  await expect(
    coordinator.getByText(reference + " · pending", { exact: true }),
  ).toBeVisible();
  await expect(
    coordinator.getByRole("button", { name: "Approve and publish listing" }),
  ).toHaveCount(0);
  await coordinator.close();
  const artisan = await browser.newPage();
  await login(artisan, "artisan");
  await artisan.goto("/operations/makers/courtyard-clay");
  await artisan.getByText(reference + " · pending", { exact: true }).click();
  await artisan.getByRole("checkbox", { name: /Approve the artwork/ }).check();
  await artisan
    .getByRole("button", { name: "Approve and publish listing" })
    .click();
  await expect(
    artisan.getByRole("heading", { name: reference, exact: true }),
  ).toBeVisible();
  await admin.goto("/admin/search?q=" + encodeURIComponent(reference));
  await expect(
    admin.getByRole("link", { name: reference, exact: true }),
  ).toBeVisible();
  await artisan
    .locator("section[id^='listing-']")
    .filter({
      has: artisan.getByRole("heading", { name: reference, exact: true }),
    })
    .getByRole("button", { name: "Pause offer" })
    .click();
  await artisan.close();
  await admin.close();
});
