import { expect, test } from "@playwright/test";

test("capture the final public release on the provided viewport", async ({
  page,
}, info) => {
  test.skip(
    process.env.KARIGAR_CAPTURE_RELEASE !== "1",
    "Opt-in local release screenshots.",
  );
  test.setTimeout(100_000);
  const routes = [
    ["home", "/"],
    ["explore", "/explore"],
    ["journal", "/explore/clay-and-light"],
    ["shop", "/shop"],
    ["artwork", "/shop/fluted-planter"],
    ["maker", "/makers/courtyard-clay"],
    ["global-search", "/search?q=clay"],
    ["textile", "/workshop#textile-study"],
    ["device-check", "/device-check"],
  ];
  for (const [name, route] of routes) {
    const response = await page.goto(route);
    expect(response?.ok()).toBeTruthy();
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.screenshot({
      path: info.outputPath(name + ".jpg"),
      quality: 82,
      type: "jpeg",
      fullPage: name !== "textile",
    });
  }
});
