import { expect, test, type Page } from "@playwright/test";

async function login(page: Page, role: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(role + "@karigar.test");
  await page.getByLabel("Password").fill("karigar-fixture-only-29");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL("/");
}

test("a maker-authored configurable design supplies the buyer’s reviewed quote", async ({
  page,
  browser,
  baseURL,
}, info) => {
  test.skip(
    info.project.name !== "desktop",
    "The authoring and buyer handoff is exercised once.",
  );
  await login(page, "artisan");
  const operations = "/operations/makers/courtyard-clay";
  await page.goto(operations);
  await page.getByText("Draft a configurable design", { exact: true }).click();
  const draft = page.locator("details").filter({
    has: page.getByText("Draft a configurable design", { exact: true }),
  });
  const name = "Clay shelf profile";
  await draft.getByLabel("Craft").selectOption("ceramics");
  await draft.getByLabel("Artwork title").fill(name);
  await draft.getByLabel("Material", { exact: true }).fill("Clay");
  await draft
    .getByLabel("Description")
    .fill("A repeatable low form for open shelving.");
  await draft.getByLabel(/Artwork price/).fill("2200");
  await draft
    .getByLabel(/^Terms/)
    .fill("Maker capacity must be confirmed before simulated payment.");
  await draft.getByLabel("Group label", { exact: true }).fill("Size");
  await draft.getByLabel("Group label in Hindi", { exact: true }).fill("आकार");
  for (const [i, label, hindi] of [
    [1, "Compact", "छोटा"],
    [2, "Wide", "चौड़ा"],
  ] as const) {
    const option = draft.getByRole("group", {
      name: "Choice " + i,
      exact: true,
    });
    await option.getByLabel("Choice label", { exact: true }).fill(label);
    await option
      .getByLabel("Choice label in Hindi", { exact: true })
      .fill(hindi);
    if (i === 2) {
      await option.getByLabel("Price adjustment in INR").fill("225");
      await option.getByLabel("Additional making days").fill("3");
    }
  }
  await draft
    .getByRole("button", { name: "Add unavailable combination" })
    .click();
  await draft
    .getByRole("group", { name: "Unavailable combination 1", exact: true })
    .getByRole("combobox")
    .selectOption({ label: "Compact" });
  await draft.getByRole("button", { name: "Save listing draft" }).click();
  await page.getByText(name + " · pending", { exact: true }).click();
  await page.getByLabel(/Approve the artwork/).check();
  await page
    .getByRole("button", { name: "Approve and publish listing" })
    .click();
  const listing = page
    .locator("section[id^='listing-']")
    .filter({ has: page.getByRole("heading", { name, exact: true }) });
  await expect(listing.getByText("published", { exact: true })).toBeVisible();
  const path =
    "/shop/" +
    (await listing.getAttribute("id"))!.slice("listing-".length) +
    "/configure";
  const buyer = await browser.newPage({ baseURL });
  try {
    await login(buyer, "buyer");
    await buyer.goto(path);
    await expect(buyer.getByRole("radio", { name: /Wide/ })).toBeChecked();
    await buyer.getByRole("radio", { name: /Compact/ }).check();
    await expect(
      buyer.getByRole("button", { name: "Review configuration" }),
    ).toBeDisabled();
    await buyer.getByRole("radio", { name: /Wide/ }).check();
    await buyer.getByRole("button", { name: "Review configuration" }).click();
    await expect(
      buyer.getByRole("heading", { name: "Review configuration" }),
    ).toBeVisible();
    await expect(buyer.getByText("₹2,685", { exact: true })).toBeVisible();
  } finally {
    await buyer.close();
  }
  await listing.getByRole("button", { name: "Pause offer" }).click();
  await expect(listing.getByText("paused", { exact: true })).toBeVisible();
});
