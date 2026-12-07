import { expect, test, type Page } from "@playwright/test";
import { conversationExamples } from "../src/lib/message-language";

test.use({
  actionTimeout: 12000,
  launchOptions: { args: ["--use-fake-device-for-media-stream"] },
});

async function login(page: Page, email: string, password: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL("/");
}

async function language(page: Page, value: string) {
  await page.locator(".message-context summary").click();
  const select = page.getByLabel("Message language");
  if ((await select.inputValue()) !== value) {
    await select.selectOption(value);
    await expect(select).toHaveValue(value);
    await expect(page.getByText("Communication language saved.")).toBeVisible();
  }
  await page.locator(".message-context summary").click();
}

async function send(page: Page, body: string) {
  await page.getByRole("textbox", { name: "Message", exact: true }).fill(body);
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  await expect(page.getByText("Message sent.", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("textbox", { name: "Message", exact: true }),
  ).toHaveValue("");
}

test("Flower-cut vessel translation, synchronization and private attachments", async ({
  page,
  browser,
  baseURL,
}, info) => {
  test.setTimeout(110_000);
  const existing = process.env.KARIGAR_MESSAGE_ORDER;
  const password =
    process.env.KARIGAR_MESSAGE_PASSWORD ?? "karigar-fixture-only-29";
  const artisan = await browser.newPage({
    baseURL,
    viewport: page.viewportSize()!,
  });
  await login(
    page,
    process.env.KARIGAR_MESSAGE_BUYER ?? "buyer@karigar.test",
    password,
  );
  if (!existing) {
    await page.goto("/shop/fluted-planter/configure");
    await page.getByRole("radio", { name: /Compact/ }).check();
    await page.getByRole("radio", { name: /Natural terracotta/ }).check();
    await page.getByRole("button", { name: "Review configuration" }).click();
    await page.getByRole("checkbox", { name: /I’ve reviewed/ }).check();
    await page.getByRole("button", { name: "Send request to maker" }).click();
    await expect(page).toHaveURL(/\/orders\//);
  }
  const id = existing ?? new URL(page.url()).pathname.split("/").at(-1);
  await login(
    artisan,
    process.env.KARIGAR_MESSAGE_ARTISAN ?? "artisan@karigar.test",
    password,
  );
  const path = "/order-messages/" + id;
  await Promise.all([page.goto(path), artisan.goto(path)]);
  const title = existing ? "Flower-cut vessel" : "Fluted planter";
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(artisan.getByRole("heading", { name: title })).toBeVisible();
  if (existing)
    expect(
      await page.locator(".message-bubble").count(),
    ).toBeGreaterThanOrEqual(3);
  await language(page, "en");
  await language(artisan, "hi");
  const [question, reply] = conversationExamples;
  const makerMessages = artisan
    .locator(".message-bubble")
    .filter({ hasText: question.hi });
  const buyerMessages = page
    .locator(".message-bubble")
    .filter({ hasText: reply.en });
  const makerBaseline = await makerMessages.count();
  const buyerBaseline = await buyerMessages.count();
  const translationsBaseline = await buyerMessages
    .getByText("Sample translation · English")
    .count();
  for (const original of Object.values(question)) await send(page, original);
  for (const original of Object.values(reply)) await send(artisan, original);
  await expect(makerMessages).toHaveCount(makerBaseline + 4);
  await expect(buyerMessages).toHaveCount(buyerBaseline + 4);
  await expect(
    buyerMessages.getByText("Sample translation · English"),
  ).toHaveCount(translationsBaseline + 3);
  const bengali = buyerMessages
    .filter({ has: page.getByRole("button", { name: "Show original" }) })
    .nth(-2);
  await bengali.getByRole("button", { name: "Show original" }).click();
  await expect(
    page
      .locator('.message-body[lang="bn"]')
      .getByText(reply.bn, { exact: true }),
  ).toBeVisible();
  const arbitrary = "আজ বিকেলে আলো বদলে যায়।";
  await send(artisan, arbitrary);
  const original = page
    .locator(".message-bubble")
    .filter({ hasText: arbitrary })
    .last();
  await expect(original.getByText("Translation unavailable")).toBeVisible();
  await original.getByRole("button", { name: "Request translation" }).click();
  await expect(original.getByText(arbitrary)).toBeVisible();
  await expect(
    artisan
      .locator(".message-bubble")
      .filter({ hasText: arbitrary })
      .last()
      .getByText("Read", { exact: true }),
  ).toBeVisible();
  const image = "database/fixtures/thread-study.png";
  await page.getByLabel("Attach image or audio").setInputFiles(image);
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  const attached = artisan
    .getByRole("img", { name: "Private image attached to this message" })
    .last();
  await expect(attached).toBeVisible();
  const src = await attached.getAttribute("src");
  expect(src).toMatch(/^\/api\/order-messages\//);
  if (info.project.name === "desktop") {
    await page.context().grantPermissions(["microphone"]);
    await page.getByRole("button", { name: "Record voice" }).click();
    const stop = page.getByRole("button", { name: "Stop recording" });
    await expect(stop).toBeVisible();
    await page.waitForTimeout(850);
    await stop.click();
    await expect(
      page.getByText("Voice message · private attachment"),
    ).toBeVisible();
    const originalVoiceCount = await artisan
      .locator(".message-list audio")
      .count();
    await page
      .getByRole("button", { name: "Send message", exact: true })
      .click();
    await expect(artisan.locator(".message-list audio")).toHaveCount(
      originalVoiceCount + 1,
    );
    const audio = artisan.locator(".message-list audio").last();
    await audio.evaluate((element: HTMLAudioElement) => element.play());
    await expect
      .poll(() =>
        audio.evaluate((element: HTMLAudioElement) => element.currentTime),
      )
      .toBeGreaterThan(0.1);
    await page.evaluate(() => {
      Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
        configurable: true,
        value: async () => {
          throw new DOMException("Permission denied", "NotAllowedError");
        },
      });
    });
    await page.getByRole("button", { name: "Record voice" }).click();
    await expect(
      page.getByText(/Microphone permission was denied/),
    ).toBeVisible();
    await page.evaluate(() =>
      Object.defineProperty(window, "MediaRecorder", {
        configurable: true,
        value: undefined,
      }),
    );
    await page.getByRole("button", { name: "Record voice" }).click();
    await expect(
      page.getByText(/Microphone recording is unavailable/),
    ).toBeVisible();
  }
  const outsider = await browser.newPage({ baseURL });
  expect((await outsider.request.get(src!)).status()).toBe(404);
  if (!existing) {
    await login(outsider, "admin@karigar.test", password);
    expect((await outsider.request.get(src!)).status()).toBe(404);
    expect(
      (await outsider.request.get("/api/order-messages/" + id)).status(),
    ).toBe(404);
  }
  await expect(
    page.getByRole("link", { name: "← Messages", exact: true }),
  ).toHaveAttribute("href", "/buyer/messages");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  if (process.env.KARIGAR_CAPTURE_SHELL === "1") {
    await page.screenshot({
      path: info.outputPath("flower-cut-vessel-buyer.png"),
      fullPage: true,
    });
    await artisan.screenshot({
      path: info.outputPath("flower-cut-vessel-maker.png"),
      fullPage: true,
    });
  }
  if (!existing) {
    await page.goto("/orders/" + id);
    await page.getByRole("button", { name: "Withdraw request" }).click();
    await expect(page.getByRole("status")).toContainText("Order updated.");
  }
  await outsider.close();
  await artisan.close();
});

test("Explore and maker portraits use balanced layouts", async ({
  page,
}, info) => {
  for (const [path, name] of [
    ["/explore", "explore-layout"],
    ["/makers", "maker-layout"],
  ]) {
    await page.goto(path);
    await expect(page.getByRole("main")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(page.viewportSize()!.width);
    await expect(page.getByText("AI reference", { exact: true })).toHaveCount(
      0,
    );
    if (path === "/makers") {
      const portraits = page.locator(".makers-featured .maker-photo img");
      await expect(portraits).toHaveCount(2);
      const sizes = await portraits.evaluateAll((images) =>
        images.map((image) => image.getBoundingClientRect().height),
      );
      expect(Math.abs(sizes[0] - sizes[1])).toBeLessThan(1);
    }
    if (process.env.KARIGAR_CAPTURE_SHELL === "1") {
      for (const picture of await page.locator("main img").all()) {
        await picture.scrollIntoViewIfNeeded();
        await expect
          .poll(() =>
            picture.evaluate((img: HTMLImageElement) => img.naturalWidth),
          )
          .toBeGreaterThan(0);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: info.outputPath(name + ".png"),
        fullPage: true,
      });
    }
  }
});
