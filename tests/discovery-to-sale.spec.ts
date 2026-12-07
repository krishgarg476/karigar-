import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { openDatabase } from "../src/server/data/database.ts";
import { seed } from "../src/server/data/seed.ts";

const fixturePassword = "karigar-fixture-only-29";
const studioEmail = "onboarding-journey@karigar.test";
const studioPassword = "fixture-artisan-journey-42";
const maker = "Quiet Rim Workshop";
const lead = "A quieter foot beneath the rim";
const story = "How the foot supports the bowl";
const artwork = "Quiet rim serving bowl";
const terms = "The maker confirms this exact finished bowl before checkout.";
const caseReason = "The care note for my bowl has not arrived.";
const resolution = "The maker's care note is now available in the case.";

async function signIn(page: Page, email: string, password = fixturePassword) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
}

function drawer(page: Page, name: string | RegExp) {
  const title = page.locator("summary").filter({ hasText: name });
  return {
    open: async () => {
      await expect(title).toBeVisible();
      if ((await title.locator("..").getAttribute("open")) === null)
        await title.click();
    },
    body: title.locator(".."),
  };
}

test("QA-02 · one discovery, maker-authorized sale and Help case across four roles", async ({
  browser,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "The connected write journey runs once on a new database.",
  );
  test.skip(
    process.env.KARIGAR_JOURNEY !== "1",
    "Enable the dedicated persistent journey with KARIGAR_JOURNEY=1 after building.",
  );
  test.setTimeout(150_000);
  await mkdir(".karigar-local", { recursive: true });
  const directory = await mkdtemp(".karigar-local/journey-");
  let db = await openDatabase(directory);
  try {
    await seed(db, fixturePassword);
  } finally {
    await db.close();
  }
  const port = Number(process.env.KARIGAR_JOURNEY_PORT ?? 3140);
  const baseURL = `http://127.0.0.1:${port}`;
  let server: ChildProcess | undefined;
  async function start() {
    server = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "start",
        "--hostname",
        "127.0.0.1",
        "--port",
        String(port),
      ],
      {
        env: {
          ...process.env,
          KARIGAR_MODE: "demo",
          KARIGAR_DB_DIR: directory,
        },
        stdio: "ignore",
        windowsHide: true,
      },
    );
    await expect
      .poll(
        async () => {
          if (server?.exitCode != null)
            throw new Error("The journey server exited during startup.");
          return (
            await fetch(baseURL, { signal: AbortSignal.timeout(1500) }).catch(
              () => null,
            )
          )?.status;
        },
        { timeout: 25_000 },
      )
      .toBe(200);
  }
  async function stop() {
    if (!server || server.exitCode != null || server.signalCode != null) return;
    const exited = once(server, "exit");
    server.kill();
    await exited;
  }
  const [buyer, admin, coordinator, artisan, outsider, reviewer] =
    await Promise.all(
      Array.from({ length: 6 }, () => browser.newPage({ baseURL })),
    );
  for (const page of [buyer, admin, coordinator, artisan, outsider, reviewer])
    page.setDefaultTimeout(9000);
  try {
    await start();
    let leadPath = "",
      makerPath = "",
      taskPath = "",
      storyPath = "",
      listingPath = "",
      orderPath = "",
      casePath = "";
    await test.step("Discovery: a buyer submits an attributed story and a private lead", async () => {
      await buyer.goto("/makers");
      await buyer.locator('a[href="/makers/courtyard-clay"]').first().click();
      await expect(buyer).toHaveURL(/\/makers\/courtyard-clay$/);
      await signIn(buyer, "buyer@karigar.test");
      await buyer.goto("/explore/contribute");
      await buyer.getByLabel("Title", { exact: true }).fill(lead);
      await buyer
        .getByLabel("Tell the story in your own words")
        .fill(
          "A fictional visitor notes how the rim casts a shallow shadow across the serving bowl.",
        );
      await buyer.getByLabel("Public maker credit").fill(maker);
      await buyer.locator('select[name="craft"]').selectOption("ceramics");
      await buyer.getByLabel("Approximate region").selectOption("jaipur");
      await buyer
        .getByLabel("Private contact lead")
        .fill("Internal field reference JY-713");
      await buyer.getByRole("checkbox", { name: /Publish my story/ }).check();
      await buyer.getByRole("button", { name: "Publish story" }).click();
      await expect(buyer.getByRole("heading", { name: lead })).toBeVisible();
      leadPath = new URL(buyer.url()).pathname;
      await expect(
        buyer.getByText("Internal field reference JY-713"),
      ).toHaveCount(0);
    });
    await test.step("Operations: Admin creates the candidate; only the assigned coordinator records a visit", async () => {
      await signIn(admin, "admin@karigar.test");
      await admin.goto("/admin/artisans");
      const candidate = admin
        .locator("details")
        .filter({ has: admin.locator(`a[href='${leadPath}']`) })
        .first();
      await candidate.locator("summary").first().click();
      await candidate
        .getByText("Create a new candidate", { exact: true })
        .click();
      await candidate.getByLabel("Artisan name").fill(maker);
      const form = candidate.locator("form").filter({
        has: admin.getByRole("button", { name: "Create candidate" }),
      });
      await form.locator('select[name="region"]').selectOption("jaipur");
      await form.locator('select[name="craft"]').selectOption("ceramics");
      await form
        .getByLabel("Identification evidence")
        .fill("Matched the fictional visitor's workshop reference.");
      await form.getByRole("button", { name: "Create candidate" }).click();
      await expect(
        admin.getByRole("heading", { name: maker, exact: true }),
      ).toBeVisible();
      makerPath = new URL(admin.url()).pathname;
      await signIn(coordinator, "coordinator@karigar.test");
      await signIn(outsider, "river-coordinator@karigar.test");
      expect((await coordinator.goto(makerPath))?.status()).toBe(404);
      await admin.goto("/admin/coordinator-management");
      for (const [button, isTask] of [
        ["Save assignment", false],
        ["Assign field task", true],
      ] as const) {
        const action = admin.getByRole("button", { name: button });
        const form = admin.locator("form").filter({ has: action });
        await form
          .locator('select[name="maker"]')
          .selectOption({ label: maker });
        await form
          .locator('select[name="coordinator"]')
          .selectOption({ label: "Demo Coordinator" });
        if (isTask) {
          await form.getByLabel("Task title").fill("Verify the clay workshop");
          await form
            .getByLabel("Next action")
            .fill("Record a visit and discuss public story wording.");
          await form.getByLabel("Due on").fill("2030-02-10");
        }
        await action.click();
        await expect(admin).toHaveURL(
          isTask ? /\/field-tasks\// : /feedback=saved/,
        );
      }
      taskPath = new URL(admin.url()).pathname;
      expect((await outsider.goto(makerPath))?.status()).toBe(404);
      expect((await outsider.goto(taskPath))?.status()).toBe(404);
      await coordinator.goto("/coordinator/assigned-artisans");
      await coordinator.getByRole("link", { name: maker, exact: true }).click();
      await expect(coordinator).toHaveURL(baseURL + makerPath);
      await coordinator
        .getByText("Private outreach leads", { exact: true })
        .click();
      await expect(
        coordinator.getByText(/Internal field reference JY-713/),
      ).toBeVisible();
      await coordinator.goto(taskPath);
      await coordinator.getByLabel("Visit date").fill("2030-02-10");
      await coordinator
        .getByLabel("Visit purpose")
        .fill("Observe the bowl foot and rim");
      await coordinator
        .getByRole("button", { name: "Schedule field visit" })
        .click();
      await coordinator.getByText(/2030-02-10 · Observe the bowl/).click();
      await coordinator
        .getByLabel("Visit evidence or follow-up")
        .fill("The maker described the low, unglazed foot.");
      await coordinator
        .getByRole("button", { name: "Record visit outcome" })
        .click();
      await coordinator
        .getByLabel("Field evidence image")
        .setInputFiles("database/fixtures/thread-study.png");
      await coordinator
        .getByLabel("Field evidence caption")
        .fill("Fictional field evidence for the journey");
      await coordinator
        .getByRole("button", { name: "Attach field evidence" })
        .click();
      const evidence = coordinator.getByRole("img", {
        name: "Fictional field evidence for the journey",
      });
      await expect(evidence).toBeVisible();
      const source = await evidence.getAttribute("src");
      expect(source).toBeTruthy();
      expect((await outsider.request.get(source!)).status()).toBe(404);
      await admin.goto(taskPath);
      await expect(
        admin.getByRole("img", {
          name: "Fictional field evidence for the journey",
        }),
      ).toBeVisible();
    });
    await test.step("Scoped review: coordinator drafts, reviewer corrects and Admin provisions Studio", async () => {
      await coordinator.goto(makerPath);
      const profile = drawer(coordinator, /^Draft profile wording$/);
      await profile.open();
      await profile.body
        .getByLabel("Proposed biography")
        .fill(
          "A fictional Jaipur workshop studying the balance of low-rimmed serving bowls.",
        );
      await profile.body
        .getByRole("button", { name: "Save profile draft" })
        .click();
      await expect(
        coordinator.locator("p.work-notes").filter({
          hasText:
            "A fictional Jaipur workshop studying the balance of low-rimmed serving bowls.",
        }),
      ).toBeVisible();
      const draft = drawer(coordinator, /^Draft maker story$/);
      await draft.open();
      await draft.body.getByLabel("Title", { exact: true }).fill(story);
      await draft.body.getByLabel("Craft").selectOption("ceramics");
      await draft.body
        .getByLabel("Proposed story")
        .fill(
          "The unglazed foot raises the bowl evenly above the table. The maker checks the rim against the base before finishing.",
        );
      await draft.body
        .getByRole("button", { name: "Save story draft" })
        .click();
      const pending = drawer(coordinator, new RegExp(story + " · Awaiting"));
      await pending.open();
      await pending.body
        .getByRole("button", { name: "Open private review link" })
        .click();
      await expect(coordinator).toHaveURL(/\/story-review\//);
      const reviewPath = new URL(coordinator.url()).pathname;
      await reviewer.goto(reviewPath);
      await expect(
        reviewer.getByRole("heading", { name: story }),
      ).toBeVisible();
      expect(await reviewer.locator('a[href^="/studio"]').count()).toBe(0);
      await reviewer
        .getByLabel("Details")
        .fill("Please distinguish the unglazed foot from the inner surface.");
      await reviewer.getByRole("button", { name: "Send request" }).click();
      await expect(reviewer.getByRole("status")).toContainText(
        "Your request was recorded",
      );
      await coordinator.goto(makerPath);
      await expect(
        coordinator.getByText(
          "Please distinguish the unglazed foot from the inner surface.",
        ),
      ).toBeVisible();
      await expect(
        coordinator.getByRole("button", { name: "Confirm story" }),
      ).toHaveCount(0);
      await expect(
        coordinator.getByRole("button", {
          name: "Confirm selling participation",
        }),
      ).toHaveCount(0);
      await admin.goto(makerPath);
      const provisioning = drawer(admin, /^Provision optional Studio access$/);
      await provisioning.open();
      await provisioning.body.getByLabel("Artisan email").fill(studioEmail);
      await provisioning.body
        .getByRole("button", { name: "Create Studio account" })
        .click();
      await expect(admin.getByText(/Studio account linked/)).toBeVisible();
      await artisan.goto("/recover");
      await artisan.getByLabel("Email").fill(studioEmail);
      await artisan
        .getByRole("button", { name: "Request recovery", exact: true })
        .click();
      await expect(artisan.getByRole("status")).toBeVisible();
      // The local email operator reads the private outbox with the application stopped.
      await stop();
      db = await openDatabase(directory);
      let token: string;
      try {
        const result = await db.query<{ token: string }>(
          `SELECT b.token FROM karigar.demo_recovery_outbox b
          JOIN karigar.recovery_tokens r USING(digest) JOIN karigar.accounts a ON a.id=r.account_id
          WHERE a.email=$1 AND r.consumed_at IS NULL`,
          [studioEmail],
        );
        expect(result.rows).toHaveLength(1);
        token = result.rows[0].token;
      } finally {
        await db.close();
      }
      await start();
      await artisan.goto("/recover/" + token);
      await artisan.locator('input[name="password"]').fill(studioPassword);
      const confirmation = artisan.locator('input[type="password"]').nth(1);
      if (await confirmation.count()) await confirmation.fill(studioPassword);
      await artisan
        .getByRole("button", { name: "Set a new password", exact: true })
        .click();
      await expect(artisan).toHaveURL(/\/sign-in/);
      await signIn(artisan, studioEmail, studioPassword);
      await artisan.goto("/studio");
      await expect(
        artisan.getByRole("heading", { name: "Artisan Studio", exact: true }),
      ).toBeVisible();
    });
    await test.step("Maker authority: independent profile, story, selling and exact artwork approvals", async () => {
      await artisan.goto(makerPath);
      await artisan.getByLabel(/Approve this biography/).check();
      await artisan
        .getByRole("button", { name: "Publish approved profile" })
        .click();
      const pending = drawer(artisan, new RegExp(story + " · Awaiting"));
      await pending.open();
      await pending.body.getByLabel(/Confirm the story/).check();
      await pending.body.getByRole("button", { name: "Confirm story" }).click();
      const confirmed = drawer(
        artisan,
        new RegExp(story + " · Story confirmed"),
      );
      await confirmed.open();
      storyPath = (await confirmed.body
        .getByRole("link", { name: "Open story" })
        .getAttribute("href"))!;
      await expect(
        artisan.getByText("Selling permission pending", { exact: true }),
      ).toBeVisible();
      await artisan.getByLabel(/I choose to sell/).check();
      await artisan
        .getByRole("button", { name: "Confirm selling participation" })
        .click();
      await expect(
        artisan.getByText("Selling approved", { exact: true }),
      ).toBeVisible();
      const listing = drawer(artisan, /^Draft a new listing$/);
      await listing.open();
      await listing.body.getByLabel("Craft").selectOption("ceramics");
      await listing.body.getByLabel("Artwork title").fill(artwork);
      await listing.body
        .getByLabel("Material", { exact: true })
        .fill("Unglazed terracotta");
      await listing.body
        .getByLabel("Dimensions", { exact: true })
        .fill("24 × 7 cm");
      await listing.body
        .getByLabel("Description")
        .fill("A low serving bowl with an unglazed foot and a softened rim.");
      await listing.body.getByLabel(/Artwork price/).fill("2600");
      await listing.body.getByLabel(/^Terms/).fill(terms);
      await listing.body
        .getByRole("button", { name: "Save listing draft" })
        .click();
      await admin.goto(makerPath);
      await expect(
        admin.getByText(artwork + " · pending", { exact: true }),
      ).toBeVisible();
      await expect(
        admin.getByRole("button", { name: "Approve and publish listing" }),
      ).toHaveCount(0);
      const approval = drawer(artisan, new RegExp(artwork + " · pending"));
      await approval.open();
      await approval.body.getByLabel(/Approve the artwork/).check();
      await approval.body
        .getByRole("button", { name: "Approve and publish listing" })
        .click();
      await expect(
        artisan.getByRole("heading", { name: artwork }),
      ).toBeVisible();
      await buyer.goto("/shop?q=" + encodeURIComponent(artwork));
      const publicLink = buyer
        .locator('a[href^="/shop/artwork-"]')
        .filter({ hasText: artwork })
        .first();
      listingPath = (await publicLink.getAttribute("href"))!;
      await publicLink.click();
      await expect(buyer.getByRole("heading", { name: artwork })).toBeVisible();
    });
    await test.step("Purchase: confirm maker availability before payment, deliver and open order Help", async () => {
      await buyer
        .getByRole("link", { name: /request to buy/i })
        .first()
        .click();
      await buyer.getByRole("checkbox", { name: /I’ve reviewed/ }).check();
      await buyer
        .getByRole("button", { name: "Send request to maker" })
        .click();
      await expect(buyer).toHaveURL(/\/orders\//);
      orderPath = new URL(buyer.url()).pathname;
      await expect(
        buyer.getByRole("button", { name: "Simulate payment", exact: true }),
      ).toHaveCount(0);
      expect((await outsider.goto(orderPath))?.status()).toBe(404);
      await artisan.goto("/studio/notifications");
      await expect(
        artisan.locator(`a[href='${orderPath}']`).first(),
      ).toBeVisible();
      await artisan.goto(orderPath);
      await artisan
        .getByRole("button", { name: "Confirm availability", exact: true })
        .click();
      await expect(artisan.getByText(/Invited to pay/)).toBeVisible();
      await buyer.reload();
      await buyer
        .getByRole("checkbox", { name: /I accept the order terms/ })
        .check();
      await buyer
        .getByRole("button", { name: "Simulate payment", exact: true })
        .click();
      await expect(
        buyer.getByRole("heading", { name: "Accepted terms" }),
      ).toBeVisible();
      await expect(buyer.getByText(terms).first()).toBeVisible();
      await artisan.reload();
      for (const name of [
        "Start preparation",
        "Record packing",
        "Simulate dispatch",
        "Simulate delivery",
      ]) {
        await artisan.getByRole("button", { name }).click();
        await expect(artisan.getByRole("status")).toContainText(
          "Order updated.",
        );
      }
      await buyer.goto("/buyer/notifications");
      await expect(
        buyer.locator(`a[href='${orderPath}']`).first(),
      ).toBeVisible();
      await buyer.goto(orderPath);
      await expect(
        buyer.getByText("Delivered · Simulated", { exact: true }).first(),
      ).toBeVisible();
      await buyer
        .getByRole("link", { name: "Get help with this order" })
        .click();
      await buyer.getByLabel("Describe the issue").fill(caseReason);
      await buyer.getByRole("button", { name: "Open Help case" }).click();
      await expect(buyer.getByText(/Case recorded/)).toBeVisible();
      await buyer.goto("/buyer/help");
      await buyer.getByRole("link", { name: new RegExp(caseReason) }).click();
      await expect(buyer).toHaveURL(/\/cases\//);
      casePath = new URL(buyer.url()).pathname;
    });
    await test.step("Support: Admin takes ownership and the buyer receives the resolution", async () => {
      expect((await outsider.goto(casePath))?.status()).toBe(404);
      await admin.goto("/admin/support-disputes");
      await admin.getByRole("link", { name: new RegExp(caseReason) }).click();
      await expect(admin).toHaveURL(baseURL + casePath);
      await admin.locator('select[name="status"]').selectOption("in-progress");
      await admin
        .getByRole("textbox", { name: "Next action", exact: true })
        .fill("Ask the maker for the private care note.");
      await admin.getByRole("button", { name: "Save case status" }).click();
      await expect(admin.getByText(/Owner · Demo Central Admin/)).toBeVisible();
      await admin.locator('select[name="status"]').selectOption("resolved");
      await admin
        .getByRole("textbox", { name: "Next action", exact: true })
        .fill("Share the note with the buyer.");
      await admin.getByLabel("Resolution").fill(resolution);
      await admin.getByRole("button", { name: "Save case status" }).click();
      await buyer.goto("/buyer/notifications");
      await expect(
        buyer
          .getByRole("link", { name: "Help case updated", exact: true })
          .first(),
      ).toHaveAttribute("href", casePath);
      await buyer.goto(casePath);
      await expect(buyer.getByText("Resolution · " + resolution)).toBeVisible();
      if (process.env.KARIGAR_CAPTURE_SHELL === "1")
        await buyer.screenshot({
          path: info.outputPath("buyer-case-resolved.png"),
          fullPage: true,
        });
    });
    await test.step("Persistent evidence: follow the same contribution, assignment, listing, order and case IDs", async () => {
      await stop();
      db = await openDatabase(directory);
      try {
        const slug = (path: string) => path.split("/").at(-1);
        const values = [
          leadPath,
          makerPath,
          taskPath,
          storyPath,
          listingPath,
          orderPath,
          casePath,
        ].map(slug);
        const result = await db.query(
          `SELECT l.slug, o.state AS status, c.status AS case_status, c.resolution,
          (SELECT count(*)::int FROM karigar.maker_consents mc WHERE mc.maker_slug=m.slug AND mc.actor_id=m.account_id) AS consents,
          (SELECT count(*)::int FROM karigar.order_snapshots sn WHERE sn.order_id=o.id) AS snapshots,
          (SELECT count(*)::int FROM karigar.notifications n WHERE n.target=o.id::text AND n.recipient IN (o.buyer_id,m.account_id)) AS participant_notices
          FROM karigar.outreach_matches src JOIN karigar.makers m ON m.slug=src.maker_slug
          JOIN karigar.field_tasks t ON t.maker_slug=m.slug JOIN karigar.assignments a ON a.maker_slug=m.slug AND a.coordinator_id=t.coordinator_id
          JOIN karigar.field_visits v ON v.task_id=t.id JOIN karigar.field_evidence e ON e.task_id=t.id AND e.actor_id=t.coordinator_id
          JOIN karigar.stories s ON s.maker_slug=m.slug JOIN karigar.listings l ON l.maker_slug=m.slug
          JOIN karigar.orders o ON o.listing_slug=l.slug JOIN karigar.support_cases c ON c.order_id=o.id
          JOIN karigar.story_review_tokens rt ON rt.story_slug=s.slug JOIN karigar.story_requests rq ON rq.token_id=rt.id
          WHERE src.story_slug=$1 AND m.slug=$2 AND t.id=$3 AND s.slug=$4 AND l.slug=$5 AND o.id=$6 AND c.id=$7
            AND v.state='completed' AND l.published AND c.owner_id IS NOT NULL AND rq.kind='correction'`,
          values,
        );
        expect(result.rows).toHaveLength(1);
        expect(result.rows[0]).toMatchObject({
          status: "delivered",
          case_status: "resolved",
          resolution,
          consents: 4,
          snapshots: 1,
        });
        expect(
          Number(
            (result.rows[0] as { participant_notices: number })
              .participant_notices,
          ),
        ).toBeGreaterThanOrEqual(2);
        await expect(
          db.query(
            "UPDATE karigar.order_snapshots SET accepted_at=now() WHERE order_id=$1",
            [values[5]],
          ),
        ).rejects.toThrow();
      } finally {
        await db.close();
      }
    });
  } finally {
    await stop();
    await Promise.all(
      [buyer, admin, coordinator, artisan, outsider, reviewer].map((page) =>
        page.close(),
      ),
    );
  }
});
