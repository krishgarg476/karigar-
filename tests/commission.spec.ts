import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { sampleBuyerMessage, sampleMakerReply } from "../src/lib/commission";

test.use({ actionTimeout: 12_000 });

async function login(page: Page, alias: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(alias + "@karigar.test");
  await page.getByLabel("Password").fill("karigar-fixture-only-29");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL("/");
}

async function capture(page: Page, info: TestInfo, name: string) {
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

async function checkedForm(page: Page, button: string) {
  const form = page
    .locator("form")
    .filter({ has: page.getByRole("button", { name: button, exact: true }) });
  await form.getByRole("checkbox").check();
  await form.getByRole("button", { name: button, exact: true }).click();
  await expect(page.getByRole("main").getByRole("status")).toHaveText(
    "Project updated.",
  );
}

async function makeBrief(page: Page, title: string, physical = false) {
  await page.goto("/commission/new?listing=woven-wall-study");
  await expect(
    page.getByRole("heading", { name: "Enquire about commission" }),
  ).toBeVisible();
  await page.getByLabel("Object and use").fill(title);
  await page.getByLabel("Dimensions", { exact: true }).fill("50 × 60 cm");
  await page
    .getByLabel("Materials and colours")
    .fill("Natural cotton and indigo");
  await page.getByLabel("Must-haves").fill("A hanging rail");
  await page.getByLabel("What can vary").fill("Border and fringe");
  await page.getByLabel("Minimum budget").fill("1700");
  await page.getByLabel("Maximum budget").fill("3000");
  await page
    .getByLabel("Image file 1")
    .setInputFiles("database/fixtures/thread-study.png");
  await page.getByLabel("Image description 1").fill("Indigo thread reference");
  await page.getByLabel("Note to the maker 1").fill("Palette only");
  await page.getByRole("checkbox", { name: /permission to share/ }).check();
  if (physical)
    await page.locator('select[name="route"]').selectOption("physical");
  await page
    .getByRole("button", { name: "Review brief and references" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Review your brief" }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Indigo thread reference" }),
  ).toBeVisible();
}

async function proposal(page: Page, version: number) {
  const draft = page.locator("form").filter({
    has: page.getByRole("button", { name: "Save draft for readback" }),
  });
  for (const [key, text, render] of [
    ["design", "दीवार की सजावट", "Indigo wall hanging"],
    ["specification", "50 × 60 सेमी, सूती", "50 × 60 cm, natural cotton"],
    ["variation", "थोड़ी रंग भिन्नता", "Some colour variation"],
    ["timing", "15 दिन में बनेगा", "15 days to make and 2 days to dispatch"],
    ["revisions", "एक बदलाव", "One included revision"],
    ["cancellation", "काम से पहले समीक्षा", "Review before making starts"],
  ]) {
    await draft.locator('textarea[name="' + key + '"]').fill(text);
    await draft.locator('textarea[name="buyer-' + key + '"]').fill(render);
  }
  for (const [key, value] of Object.entries({
    artwork: 1900 + version * 100,
    service: 100,
    shipping: 160,
    advance: 700,
    materialsAdvance: 500,
  })) {
    await draft.locator('input[name="' + key + '"]').fill(String(value));
  }
  await draft.getByRole("button", { name: "Save draft for readback" }).click();
  await expect(
    page.getByRole("heading", { name: "Maker readback · private draft" }),
  ).toBeVisible();
  await checkedForm(page, "Issue reviewed proposal");
  await expect(
    page.getByText("Review proposal · V" + version, { exact: true }),
  ).toBeVisible();
}

test("Commission: phone-assisted sample reply without a maker sign-in", async ({
  page,
}, info) => {
  test.setTimeout(90000);
  await login(page, "buyer");
  await makeBrief(page, "Phone-assisted wall hanging " + info.project.name);
  await checkedForm(page, "Send reviewed brief");
  const composer = page.locator(".commission-composer");
  await composer.locator('textarea[name="body"]').fill(sampleBuyerMessage);
  await composer.getByText("Simulation options", { exact: true }).click();
  await composer.locator('select[name="scenario"]').selectOption("failure");
  await composer.getByRole("button", { name: "Send message" }).click();
  await expect(
    page.locator(".commission-message-meta").getByText(/Missed call/),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Run sample phone reply" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Retry simulated call" }).click();
  await page.getByRole("button", { name: "Run sample phone reply" }).click();
  await expect(
    page.getByText(/Simulated spoken reply · sample transcript/),
  ).toBeVisible();
  await expect(
    page.locator('.commission-message > p[lang="en"]').filter({
      hasText: "Yes, I can make a wall hanging in indigo and natural cotton.",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Run sample phone reply" }),
  ).toHaveCount(0);
  await capture(page, info, "phone-assisted-commission");
});

test("Commission: bilingual conversations and exact proposal advance on desktop and mobile", async ({
  page,
  browser,
}, info) => {
  test.setTimeout(120_000);
  await login(page, "buyer");
  await makeBrief(page, "Indigo wall hanging " + info.project.name);
  await capture(page, info, "brief-review");
  await checkedForm(page, "Send reviewed brief");
  const project = page.url().split("?")[0];
  await page
    .getByRole("button", { name: "Open scoped reference link" })
    .click();
  await expect(
    page.getByRole("heading", { name: "Visual references" }),
  ).toBeVisible();
  const scopedUrl = page.url();
  const anonymous = await browser.newPage();
  await anonymous.goto(scopedUrl);
  await expect(
    anonymous.getByRole("img", { name: "Indigo thread reference" }),
  ).toBeVisible();
  await expect(
    anonymous.getByText("Palette only", { exact: true }),
  ).toBeVisible();
  await expect(anonymous.getByText(/Budget request/)).toHaveCount(0);
  await anonymous.close();
  await page.goto(project);
  const composer = page.locator(".commission-composer");
  await composer.locator('textarea[name="body"]').fill(sampleBuyerMessage);
  await composer.getByText("Simulation options", { exact: true }).click();
  await composer.locator('select[name="scenario"]').selectOption("failure");
  await composer.getByRole("button", { name: "Send message" }).click();
  await expect(
    page.locator(".commission-message-meta").getByText(/Missed call/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Retry simulated call" }).click();
  await expect(
    page.locator(".commission-message").getByText(/Local-language call queued/),
  ).toBeVisible();

  const maker = await browser.newPage();
  await login(maker, "river-artisan");
  await maker.goto(project);
  await expect(
    maker.locator(".commission-message > p[lang]").filter({
      hasText: "क्या आप नील और प्राकृतिक सूत में दीवार की सजावट बना सकती हैं?",
    }),
  ).toBeVisible();
  await maker.getByRole("button", { name: "Mark interested" }).click();
  await expect(
    maker.getByText("Draft a proposal", { exact: true }),
  ).toHaveCount(0);
  await maker
    .getByRole("button", { name: "Project details", exact: true })
    .click();
  await expect(
    maker
      .getByRole("dialog")
      .getByRole("img", { name: "Indigo thread reference" }),
  ).toBeVisible();
  await maker.keyboard.press("Escape");
  await checkedForm(maker, "Confirm I reviewed the references");
  await maker.getByRole("button", { name: "Mark call readout heard" }).click();
  await expect(
    maker.getByRole("heading", { name: "Respond to the simulated call" }),
  ).toBeVisible();
  await maker
    .locator(".commission-composer textarea[name='body']")
    .fill(sampleMakerReply);
  const wave = Buffer.from(
    "524946462600000057415645666d74201000000001000100401f0000401f00000100080064617461020000008080",
    "hex",
  );
  await maker
    .locator(".commission-composer")
    .getByText("Simulation options", { exact: true })
    .click();
  await maker.locator('input[name="audio"]').setInputFiles({
    name: "demo-silence.wav",
    mimeType: "audio/wav",
    buffer: wave,
  });
  await maker.getByRole("checkbox", { name: /permit storing/ }).check();
  await maker.getByRole("button", { name: "Send maker reply" }).click();
  await expect(
    maker.locator(".commission-message > p[lang]").filter({
      hasText: sampleMakerReply,
    }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.locator(".commission-message > p[lang]").filter({
      hasText: "Yes, I can make a wall hanging in indigo and natural cotton.",
    }),
  ).toBeVisible();
  const audio = page.locator("audio");
  await expect(audio).toHaveAttribute("preload", "none");
  expect(
    (
      await page.request.get(
        new URL((await audio.getAttribute("src"))!, project).href,
      )
    ).headers()["content-type"],
  ).toBe("audio/wav");
  await capture(page, info, "commission-chat");
  await page
    .getByRole("button", { name: "Project details", exact: true })
    .click();
  await expect(
    page.getByRole("dialog").getByRole("heading", { name: "Original brief" }),
  ).toBeVisible();
  await capture(page, info, "project-details");
  await page.keyboard.press("Escape");

  await proposal(maker, 1);
  await page.reload();
  await checkedForm(page, "Approve this version");
  await expect(
    page.getByRole("button", { name: "Simulate advance payment" }),
  ).toHaveCount(0);
  await page.getByText("Request a revision in chat", { exact: true }).click();
  await page.getByLabel("Requested change").fill(sampleBuyerMessage);
  await page.getByRole("button", { name: "Send revision request" }).click();
  await expect(page.getByText(/previous version can be viewed/)).toBeVisible();
  await maker.reload();
  await proposal(maker, 2);
  await checkedForm(maker, "Approve this version");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Simulate advance payment" }),
  ).toHaveCount(0);
  await checkedForm(page, "Approve this version");
  const pay = page.locator("form").filter({
    has: page.getByRole("button", { name: "Simulate advance payment" }),
  });
  await pay.locator("select").selectOption("failure");
  await pay.getByRole("checkbox").check();
  await pay.getByRole("button", { name: "Simulate advance payment" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Declined",
  );
  await checkedForm(page, "Simulate advance payment");
  await expect(
    page.getByText("Advance recorded against this exact version."),
  ).toBeVisible();
  await capture(page, info, "approved-proposal");
  await maker.reload();
  for (const button of [
    "Mark ready",
    "Simulate dispatch",
    "Simulate delivery",
  ]) {
    await expect(
      maker.getByRole("button", { name: button, exact: true }),
    ).toBeVisible();
    await maker.getByLabel("Milestone note").fill("Simulated stage recorded");
    await maker.getByRole("button", { name: button, exact: true }).click();
    await expect(maker.getByRole("main").getByRole("status")).toBeVisible();
  }
  await maker.close();
  await page.reload();
  await page
    .getByText("Get help with this commission", { exact: true })
    .click();
  await page
    .getByLabel("Describe the issue")
    .fill("Fictional commission delivery question");
  await page.getByRole("button", { name: "Open Help request" }).click();
  await expect(
    page
      .getByRole("complementary")
      .getByText("Project Help request recorded", { exact: true }),
  ).toBeVisible();
  await page.goto("/help/cases");
  await expect(
    page.getByRole("link", {
      name: new RegExp(
        "Indigo wall hanging " + info.project.name + ".*Commission Help",
      ),
    }),
  ).toBeVisible();
});

test("Commission: assigned print delivery evidence and simulated refund", async ({
  page,
  browser,
}, info) => {
  test.skip(
    info.project.name === "mobile",
    "The coordinator workflow is exercised once.",
  );
  test.setTimeout(90_000);
  await login(page, "buyer");
  await makeBrief(page, "Physical reference study", true);
  await expect(page.getByText(/Separate visual-brief fee/)).toContainText(
    "₹180",
  );
  await checkedForm(page, "Simulate fee and send brief");
  const project = page.url().split("?")[0];
  const worker = await browser.newPage();
  await login(worker, "river-coordinator");
  await worker.goto("/coordinator");
  await expect(
    worker.getByRole("link", { name: /Physical reference study/ }),
  ).toBeVisible();
  await worker.goto(project);
  await expect(
    worker.getByRole("heading", { name: "Visual-brief delivery" }),
  ).toBeVisible();
  await expect(
    worker.getByRole("img", { name: "Indigo thread reference" }),
  ).toBeVisible();
  await expect(
    worker.getByRole("heading", { name: "Conversation" }),
  ).toHaveCount(0);
  await worker
    .getByLabel("Evidence or handoff note")
    .fill("Prepared buyer-approved sample print");
  await worker.getByRole("button", { name: "Mark pack prepared" }).click();
  await expect(
    worker.getByRole("button", { name: "Record simulated delivery" }),
  ).toBeVisible();
  await worker
    .getByText("Delivery could not be completed", { exact: true })
    .click();
  await worker
    .getByLabel("Reason for failed delivery")
    .fill("Simulated failed visit");
  await worker
    .getByRole("button", { name: "Record failure and refund fee" })
    .click();
  await expect(
    worker.getByText("Simulated visual-brief fee refunded", { exact: true }),
  ).toBeVisible();
  await worker.close();
  await page.reload();
  await expect(
    page
      .getByRole("complementary")
      .getByText("Simulated visual-brief fee refunded", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Simulate advance payment" }),
  ).toHaveCount(0);
  await makeBrief(page, "Physical handoff review", true);
  await checkedForm(page, "Simulate fee and send brief");
  const delivered = page.url().split("?")[0];
  const handoff = await browser.newPage();
  await login(handoff, "river-coordinator");
  await handoff.goto(delivered);
  await handoff
    .getByLabel("Evidence or handoff note")
    .fill("Approved print pack");
  await handoff.getByRole("button", { name: "Mark pack prepared" }).click();
  await expect(
    handoff.getByRole("button", { name: "Record simulated delivery" }),
  ).toBeVisible();
  await handoff
    .getByLabel("Evidence or handoff note")
    .fill("Simulated handoff to River Loom");
  await handoff
    .getByRole("button", { name: "Record simulated delivery" })
    .click();
  await expect(
    handoff.getByText("Print pack delivered", { exact: true }),
  ).toBeVisible();
  await capture(handoff, info, "coordinator-delivery");
  await handoff.close();
  const review = await browser.newPage();
  await login(review, "river-artisan");
  await review.goto(delivered);
  await review
    .getByRole("button", { name: "Project details", exact: true })
    .click();
  await expect(
    review
      .getByRole("dialog")
      .getByRole("img", { name: "Indigo thread reference" }),
  ).toBeVisible();
  await review.keyboard.press("Escape");
  await checkedForm(review, "Confirm I reviewed the references");
  await review.close();
});
