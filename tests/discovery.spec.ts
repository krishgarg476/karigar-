import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page, context, baseURL }) => {
  const url = baseURL ?? "http://127.0.0.1:3100";
  await context.addCookies([
    { name: "karigar_landing_seen_v1", value: "1", url },
  ]);
  await page.addInitScript(() => {
    window.localStorage.setItem("karigar_landing_seen_v1", "1");
  });
});

async function signIn(page: Page, alias = "buyer") {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(alias + "@karigar.test");
  await page.getByLabel("Password").fill("karigar-fixture-only-29");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL("/");
}

test("public story, artisan and artwork share linked records and fit both viewports", async ({
  page,
}, info) => {
  const paths = [
    ["/", "home", "Every piece begins with a pair of hands."],
    ["/explore", "explore", "Explore"],
    ["/shop", "shop", "Shop"],
    ["/makers/courtyard-clay", "maker", "Courtyard Clay"],
    ["/shop/low-clay-bowl", "artwork", "Low clay bowl"],
  ] as const;
  for (const [path, name, title] of paths) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { level: 1, name: title, exact: true }),
    ).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const visibleImages = page.locator("main img").filter({ visible: true });
    expect(await visibleImages.count()).toBeGreaterThan(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(page.viewportSize()!.width);
    if (path === "/") {
      await expect(page.locator(".living-atelier > section")).toHaveCount(9);
      const hero = page.locator(".atelier-hero img");
      await expect
        .poll(() => hero.evaluate((img: HTMLImageElement) => img.currentSrc))
        .toContain(
          info.project.name === "mobile"
            ? "potter-hands-mobile.webp"
            : "video-01-hero-pottery.webp",
        );
      expect(
        await hero.evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
        ),
      ).toBe(true);
      if (info.project.name === "mobile") {
        expect(
          await page
            .locator(".atelier-hero-copy")
            .evaluate((element) => getComputedStyle(element).animationName),
        ).toBe("none");
      }
    }
    if (process.env.KARIGAR_CAPTURE_SHELL === "1") {
      await page.screenshot({
        path: info.outputPath(name + ".png"),
        fullPage: name !== "home",
      });
    }
  }
  await page
    .getByRole("link", { name: "Clay and light", exact: false })
    .click();
  await expect(page).toHaveURL("/explore/clay-and-light");
  await expect(
    page.getByText("Maker confirmed", { exact: false }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Courtyard Clay", exact: false })
    .first()
    .click();
  await expect(page).toHaveURL("/makers/courtyard-clay");
  await page.getByRole("link", { name: /Low clay bowl/ }).click();
  await expect(page).toHaveURL("/shop/low-clay-bowl");
  await expect(page.getByText(/single fictional bowl/)).toBeVisible();
});

test("Shop and Explore combine facets in their URLs and localized search produces typed links", async ({
  page,
}, info) => {
  test.skip(
    info.project.name === "mobile",
    "The other test covers mobile layout and shared routing.",
  );
  await page.goto("/shop?craft=ceramics");
  const filters = page.getByRole("search", { name: "Filter artwork" });
  await filters.getByLabel("Region").selectOption("jaipur");
  await filters
    .getByLabel("Artisan", { exact: true })
    .selectOption("courtyard-clay");
  await filters.getByLabel("Material").selectOption("Clay");
  await filters.getByLabel("Listing type").selectOption("store");
  await filters.getByLabel("Search the shop").fill("clay bowl");
  await filters.getByLabel("Minimum price").fill("1500");
  await filters.getByLabel("Maximum price").fill("1900");
  await filters.getByLabel("Sort by").selectOption("price-asc");
  await filters.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/type=store/);
  await page.reload();
  await expect(page.locator(".listing-card")).toHaveCount(1);
  await expect(
    page.getByRole("heading", { name: "Low clay bowl" }),
  ).toBeVisible();
  await page.goto("/shop?sort=price-desc");
  await expect(
    page.locator(".listing-card").first().getByRole("heading"),
  ).toHaveText("Fluted planter");
  await page.goto("/explore");
  const journalFilters = page.getByRole("search", { name: "Filter stories" });
  await journalFilters
    .getByLabel("Subject", { exact: true })
    .selectOption("craft");
  await journalFilters
    .getByLabel("Format", { exact: true })
    .selectOption("photo");
  await journalFilters
    .getByLabel("Origin", { exact: true })
    .selectOption("maker");
  await journalFilters.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/origin=maker/);
  await expect(page.locator(".story-card")).toHaveCount(1);
  await expect(
    page.getByRole("heading", { name: "Two lines of thread" }),
  ).toBeVisible();
  await page.goto("/search?q=clay");
  for (const heading of ["Artwork", "Artisans", "Crafts", "Stories"])
    await expect(
      page.getByRole("heading", { name: heading, exact: true }),
    ).toBeVisible();
  await page.getByRole("link", { name: /^Crafts \(/ }).click();
  await expect(page).toHaveURL(/type=craft/);
  await page.getByRole("link", { name: /Ceramics/ }).click();
  await expect(page).toHaveURL("/shop?craft=ceramics");
  await page.getByRole("button", { name: "हिन्दी" }).click();
  await expect(
    page.getByRole("heading", { name: "उथला मिट्टी का कटोरा" }),
  ).toBeVisible();
  await page.goto("/search?q=" + encodeURIComponent("मिट्टी"));
  await expect(
    page.getByRole("heading", { name: "कृतियाँ", exact: true }),
  ).toBeVisible();
  await page.goto("/makers?q=Prayagraj");
  await expect(
    page.getByRole("heading", { name: "नदी का करघा" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "आँगन की मिट्टी" })).toHaveCount(
    0,
  );
});

test("the planter and woven study show their own illustrations throughout public discovery", async ({
  page,
}, info) => {
  test.setTimeout(90_000);
  const pieces = [
    {
      slug: "fluted-planter",
      title: "Fluted planter",
      alt: "Fluted terracotta planter on a sunlit stone ledge",
      maker: "courtyard-clay",
      related: "low-clay-bowl",
      query: "fluted",
    },
    {
      slug: "woven-wall-study",
      title: "Woven wall study",
      alt: "Indigo and cream geometric woven wall hanging with fringe on a wooden rail",
      maker: "river-loom",
      related: "border-cloth",
      query: "woven",
    },
  ] as const;
  async function checkCard(piece: (typeof pieces)[number]) {
    const card = page.locator(".listing-card").filter({
      has: page.getByRole("heading", { name: piece.title, exact: true }),
    });
    const image = card.getByRole("img", { name: piece.alt, exact: true });
    await expect(card.getByText("AI reference")).toHaveCount(0);
    await expect(image).toHaveAttribute(
      "src",
      "/assets/images/catalogue/" + piece.slug + "-thumb.webp",
    );
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBe(561);
    await expect(card.getByText("Illustration pending")).toHaveCount(0);
  }
  async function capture(name: string) {
    if (process.env.KARIGAR_CAPTURE_SHELL === "1") {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: info.outputPath(name + ".png"),
        fullPage: true,
      });
    }
  }

  await page.goto("/");
  for (const piece of pieces) await checkCard(piece);
  await page.goto("/shop");
  for (const piece of pieces) await checkCard(piece);
  await expect(page.locator(".listing-card")).toHaveCount(4);
  await capture("shop-catalogue-images");

  for (const piece of pieces) {
    await page.goto("/makers/" + piece.maker);
    await checkCard(piece);
    await page.goto("/shop/" + piece.related);
    await checkCard(piece);
    await page.goto("/search?q=" + piece.query + "&type=artwork");
    const result = page
      .locator(".search-artwork")
      .filter({ hasText: piece.title });
    await expect(result).toHaveAttribute("href", "/shop/" + piece.slug);
    await expect(result.getByRole("img", { name: piece.alt })).toHaveAttribute(
      "src",
      "/assets/images/catalogue/" + piece.slug + "-thumb.webp",
    );
    await expect(result.getByText("AI reference")).toHaveCount(0);
    await result.click();
    await expect(page).toHaveURL("/shop/" + piece.slug);
    const gallery = page.locator(".piece-gallery");
    const image = gallery.getByRole("img", { name: piece.alt });
    await expect(image).toHaveAttribute(
      "src",
      "/assets/images/catalogue/" + piece.slug + ".webp",
    );
    await expect
      .poll(() =>
        image.evaluate((img: HTMLImageElement) => [
          img.naturalWidth,
          img.naturalHeight,
        ]),
      )
      .toEqual([1122, 1402]);
    await expect(
      gallery.getByText("Illustration", { exact: true }).first(),
    ).toBeVisible();
    await expect(gallery.getByText("Illustration pending")).toHaveCount(0);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(page.viewportSize()!.width);
    await capture(piece.slug);
  }
  await page.getByRole("button", { name: "हिन्दी" }).click();
  await expect(page.locator(".piece-gallery img")).toHaveAttribute(
    "alt",
    /नीले और क्रीम रंग/,
  );
  await expect(page.locator(".piece-gallery figcaption").first()).toContainText(
    "उदाहरण चित्र",
  );
});

test("all four listing actions guard separate deferred purchase paths", async ({
  page,
  request,
}, info) => {
  test.skip(
    info.project.name === "mobile",
    "Authorization behaves identically across viewports.",
  );
  const paths = [
    ["/shop/low-clay-bowl", "Buy now", "/shop/low-clay-bowl/checkout"],
    ["/shop/border-cloth", "Request to buy", "/shop/border-cloth/request"],
    [
      "/shop/fluted-planter",
      "Customize & order",
      "/shop/fluted-planter/configure",
    ],
    [
      "/shop/woven-wall-study",
      "Enquire about commission",
      "/commission/new?listing=woven-wall-study",
    ],
  ] as const;
  for (const [, , path] of paths) {
    const result = await request.get(path, { maxRedirects: 0 });
    expect(result.status()).toBe(307);
    const location = new URL(result.headers().location, "http://localhost");
    expect(location.pathname).toBe("/sign-in");
    expect(location.searchParams.get("next")).toBe(path);
  }
  expect((await request.get("/shop/border-cloth/checkout")).status()).toBe(404);
  await signIn(page);
  for (const [listing, action, path] of paths) {
    await page.goto(listing);
    const purchase = page
      .getByRole("link", { name: action, exact: true })
      .first();
    if (path.endsWith("/checkout") && !(await purchase.isVisible())) {
      await expect(
        page.getByText("This piece is currently unavailable."),
      ).toBeVisible();
      await page.goto(path);
      await expect(
        page.getByRole("heading", { name: "Currently unavailable" }),
      ).toBeVisible();
    } else await purchase.click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole("heading", { name: action })).toBeVisible();
    if (path.startsWith("/commission")) {
      await expect(page.getByText("A work in conversation")).toBeVisible();
    } else {
      await expect(page.getByText("The order atelier")).toBeVisible();
    }
  }
});

test("contact paths, FAQ, Help and draft policies provide meaningful navigation", async ({
  page,
}, info) => {
  test.skip(
    info.project.name === "mobile",
    "Shared route behavior is checked once.",
  );
  await page.goto("/contact");
  const entries = [
    ["Open Help", "/contact/buyer", "Buyers"],
    ["Read about maker participation", "/contact/artisan", "Artisans"],
    ["Read the FAQs", "/contact/general", "General enquiries"],
    ["About Karigar", "/contact/business", "Business partnerships"],
  ] as const;
  for (const [link, path, heading] of entries) {
    await expect(
      page.getByRole("main").getByRole("link", { name: link, exact: false }),
    ).toHaveAttribute("href", path);
    await page.goto(path);
    await expect(
      page.getByRole("heading", { name: heading, level: 1 }),
    ).toBeVisible();
    await page.goto("/contact");
  }
  await page.goto("/faq");
  await page
    .getByText("Can I browse without an account?", { exact: true })
    .press("Enter");
  await expect(
    page.getByText(/Stories, artwork and maker profiles are open/),
  ).toBeVisible();
  await page.goto("/help/cases");
  await expect(page).toHaveURL("/sign-in");
  for (const path of ["/privacy", "/terms"]) {
    await page.goto(path);
    await expect(page.getByText("Draft policy", { exact: true })).toBeVisible();
  }
});

test("buyer journal actions and an illustrated contribution persist without exposing private text", async ({
  page,
  request,
}, info) => {
  test.skip(
    info.project.name === "mobile",
    "Authorization and database operations are viewport-independent.",
  );
  await page.goto("/explore/contribute");
  await expect(page).toHaveURL("/sign-in");
  await signIn(page, "artisan");
  expect((await page.goto("/explore/contribute"))?.status()).toBe(404);
  await signIn(page);
  await page.goto("/explore/clay-and-light");
  const save = page.getByRole("button", { name: "Save story", exact: true });
  const active = (await save.getAttribute("aria-pressed")) === "true";
  await save.click();
  await expect(save).toHaveAttribute("aria-pressed", String(!active));
  await page.reload();
  await expect(save).toHaveAttribute("aria-pressed", String(!active));
  if (active) {
    await save.click();
    await expect(save).toHaveAttribute("aria-pressed", "true");
  }
  await page.goto("/explore?saved=1");
  await expect(
    page.getByRole("heading", { name: "Saved stories", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Clay and light/ }),
  ).toBeVisible();
  await page.goto("/explore/clay-and-light");
  await page.getByText("Share story", { exact: true }).click();
  await expect(page.getByLabel("Story link")).toHaveValue(
    /explore\/clay-and-light$/,
  );
  const comment = "Fictional browser note " + Date.now();
  await page.getByLabel("Public comment").fill(comment);
  await page.getByRole("button", { name: "Post comment" }).click();
  await expect(page.getByText(comment, { exact: true })).toBeVisible();
  await page.getByText("Report story", { exact: true }).click();
  await page.getByLabel("Reason", { exact: true }).selectOption("rights");
  await page.getByLabel("Details for Karigar").fill("Private test report");
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(
    page.getByText("Your report was recorded privately."),
  ).toBeVisible();
  await page.goto("/explore/contribute");
  const title = "Fictional sample story " + Date.now();
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page
    .getByLabel("Tell the story in your own words")
    .fill(
      "A fictional contributor looked at colour and thread in a demonstration workshop.",
    );
  await page.getByLabel("Craft", { exact: true }).selectOption("textiles");
  await page
    .getByLabel("Photo (optional")
    .setInputFiles("database/fixtures/thread-study.png");
  await page.getByLabel("Describe the photo").fill("Fictional woven lines");
  await page.getByLabel("Permission to use the photo").selectOption("original");
  await page
    .getByLabel("Public photographer")
    .fill("Fictional photograph credit");
  await page
    .getByLabel("Permission details")
    .fill("Testing rights from fictional author");
  await page.getByLabel("Private contact lead").fill("TEST-PRIVATE-CONTACT");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Publish story" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(
    page.getByText("Maker confirmation pending", { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Fictional woven lines" }),
  ).toBeVisible();
  await expect(
    page.getByText("Image credit: Fictional photograph credit"),
  ).toBeVisible();
  const catalogue = await request.get("/api/catalogue");
  expect(await catalogue.text()).not.toMatch(
    /TEST-PRIVATE-CONTACT|Private test report|Testing rights from fictional author/,
  );
  const anonymous = await request.get(new URL(page.url()).pathname);
  const html = await anonymous.text();
  expect(html).toContain(title);
  expect(html).not.toMatch(/TEST-PRIVATE-CONTACT|Private test report/);
});
