import { expect, type Page, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { openVersion } from "./content-studio.ts";

async function switchTo(page: Page, persona: RegExp) {
  await page.getByRole("button", { name: /^DEV · / }).click();
  await page
    .getByRole("region", { name: "Dev user switcher" })
    .getByRole("button", { name: persona })
    .click();
}

async function openCoreVersions(page: Page) {
  await page.getByRole("banner").getByRole("button", { name: "Administration" }).click();
  await page.getByRole("menuitem", { name: "Content Studio" }).click();
  await page
    .getByRole("list", { name: "Content owners" })
    .getByRole("link", { name: "Core" })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Core versions" })).toBeVisible();
}

/** Creates a draft of core described `description`, then opens its content entries. */
async function openNewCoreDraft(page: Page, description: string) {
  await page.getByRole("button", { name: "New draft" }).click();
  const sheet = page.getByRole("dialog", { name: "New draft for Core" });
  await sheet.getByRole("textbox", { name: "Description (optional)" }).fill(description);
  await sheet.getByRole("button", { name: "Create draft" }).click();
  const row = page.getByRole("table", { name: "Versions" }).getByRole("row").filter({
    hasText: description,
  });
  const number = (await row.getByRole("rowheader").textContent())?.replace("v", "") ?? "";
  await row.getByRole("link", { name: `v${number}`, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: `Version ${number}` })).toBeVisible();
  return number;
}

/** Publishes draft `number` from its versions page, after confirming `changed` entries. */
async function publish(page: Page, number: string, changed: string) {
  await page
    .getByRole("navigation", { name: "Breadcrumb" })
    .getByRole("link", { name: "Core" })
    .click();
  await page.getByRole("button", { name: `Actions for version ${number}` }).click();
  await page.getByRole("menuitem", { name: "Publish" }).click();
  const sheet = page.getByRole("dialog", { name: `Publish version ${number} for Core` });
  await expect(sheet.getByRole("heading", { name: "1 content entry changed" })).toBeVisible();
  await expect(sheet.getByRole("listitem")).toContainText(changed);
  await expectNoAxeViolations(page);
  await sheet.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText(`Version ${number} is live for Core`)).toBeVisible();
}

/** Makes past version `number` of core live again, after confirming `changed` entries. */
async function makeLive(page: Page, number: string, changed: string) {
  await openCoreVersions(page);
  await page.getByRole("button", { name: `Actions for version ${number}` }).click();
  await page.getByRole("menuitem", { name: "Make live" }).click();
  const sheet = page.getByRole("dialog", { name: `Make version ${number} live for Core` });
  await expect(sheet.getByRole("heading", { name: "1 content entry changed" })).toBeVisible();
  await expect(sheet.getByRole("listitem")).toContainText(changed);
  await expectNoAxeViolations(page);
  await sheet.getByRole("button", { name: "Make live" }).click();
  await expect(page.getByText(`Version ${number} is live for Core`)).toBeVisible();
}

test("an administrator publishes a draft and makes a past version live, and a user sees each on their next load", async ({
  page,
}) => {
  // One journey through publish and Make live, switching users and reloading six times.
  test.slow();
  await page.goto("/");
  await switchTo(page, /Alex Admin/);
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Alex Admin" })).toBeVisible();
  await openCoreVersions(page);

  const number = await openNewCoreDraft(page, "Warmer greeting");
  await page
    .getByRole("searchbox", { name: "Search by wording or key" })
    .fill("core.home.greeting");
  await page.getByRole("button", { name: "Hello, {displayName}" }).click();
  const editor = page.getByRole("dialog", { name: "Edit content entry" });
  await editor
    .getByRole("textbox", { name: `Wording in version ${number}` })
    .fill("Welcome back, {displayName}");
  await editor.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(`Content entry saved to version ${number}`)).toBeVisible();

  await publish(page, number, "Welcome back, {displayName}");

  await switchTo(page, /Nova New/);
  await page.reload();
  await expect(
    page.getByRole("heading", { level: 1, name: "Welcome back, Nova New" }),
  ).toBeVisible();

  // A new draft starts from the live wording. Publishing it reset leaves the greeting as it was
  // for the specs that follow.
  await switchTo(page, /Alex Admin/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Welcome back, Alex Admin" }),
  ).toBeVisible();
  await openCoreVersions(page);
  const next = await openNewCoreDraft(page, "Default greeting");
  await page.getByRole("checkbox", { name: "Customized only" }).check();
  await page.getByRole("button", { name: "Welcome back, {displayName}" }).click();
  await page
    .getByRole("dialog", { name: "Edit content entry" })
    .getByRole("button", { name: "Reset to default" })
    .click();
  await expect(page.getByText("Customization removed; default wording applies")).toBeVisible();
  await publish(page, next, "Hello, {displayName}");

  await switchTo(page, /Nova New/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova New" })).toBeVisible();

  // Make live brings back the earlier version as it was, and its wording stays view-only.
  await switchTo(page, /Alex Admin/);
  await makeLive(page, number, "Welcome back, {displayName}");
  await openVersion(page, number);
  await expect(page.getByText(`Version ${number} is view-only`)).toBeVisible();
  await page.getByRole("button", { name: "Welcome back, {displayName}" }).click();
  const entry = page.getByRole("dialog", { name: "Content entry" });
  await expect(entry.getByRole("textbox")).toHaveCount(0);
  await expectNoAxeViolations(page);
  await entry.getByRole("button", { name: "Close" }).click();

  await switchTo(page, /Nova New/);
  await page.reload();
  await expect(
    page.getByRole("heading", { level: 1, name: "Welcome back, Nova New" }),
  ).toBeVisible();

  // Making the reset version live again leaves the greeting as it was for the specs that follow.
  await switchTo(page, /Alex Admin/);
  await makeLive(page, next, "Hello, {displayName}");
  await switchTo(page, /Nova New/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova New" })).toBeVisible();
});
