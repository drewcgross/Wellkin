import { PersonaKey } from "@wellkin/dev-seed";
import { expect, type Page, test } from "./fixtures.ts";
import { expectNoAxeViolations } from "./axe.ts";
import { draftThroughApi, openVersion } from "./content-studio.ts";
import { type Invoke, invokerAs } from "./invoke.ts";
import { restoreContentAfterEach } from "./restore.ts";

// Each journey arranges the versions it starts from and puts content back after, so they can
// run on different workers at once.
test.describe.configure({ mode: "parallel" });
restoreContentAfterEach();

const GREETING = "core.home.greeting";

async function switchTo(page: Page, persona: RegExp) {
  await page.getByRole("button", { name: /^DEV · / }).click();
  await page
    .getByRole("tabpanel", { name: "Users" })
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

/** Publishes draft `number` from its versions page, after checking it changes one entry. */
async function publish(page: Page, number: string) {
  await page
    .getByRole("navigation", { name: "Breadcrumb" })
    .getByRole("link", { name: "Core" })
    .click();
  await page.getByRole("button", { name: `Actions for version ${number}` }).click();
  await page.getByRole("menuitem", { name: "Publish" }).click();
  const sheet = page.getByRole("dialog", { name: `Publish version ${number} for Core` });
  await expect(sheet.getByRole("definition").last()).toHaveText("1");
  await expectNoAxeViolations(page);
  await sheet.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText(`Version ${number} is live for Core`)).toBeVisible();
}

/** Makes past version `number` of core live again, after checking it changes one entry. */
async function makeLive(page: Page, number: string) {
  await openCoreVersions(page);
  await page.getByRole("button", { name: `Actions for version ${number}` }).click();
  await page.getByRole("menuitem", { name: "Make live" }).click();
  const sheet = page.getByRole("dialog", { name: `Make version ${number} live for Core` });
  await expect(sheet.getByRole("definition").last()).toHaveText("1");
  await expectNoAxeViolations(page);
  await sheet.getByRole("button", { name: "Make live" }).click();
  await expect(page.getByText(`Version ${number} is live for Core`)).toBeVisible();
}

/** Publishes a core version with the greeting `wording` (null: the default), through the API. */
async function publishGreeting(invoke: Invoke, description: string, wording: string | null) {
  const { id, number } = await draftThroughApi(invoke, "core", description, {
    [GREETING]: wording,
  });
  await invoke("system.content.publishDraft", { id });
  return number;
}

test("an administrator publishes a draft, and a user sees it on their next load", async ({
  page,
}) => {
  await page.goto("/");
  await switchTo(page, /Alex Admin/);
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Alex" })).toBeVisible();
  await openCoreVersions(page);

  const number = await openNewCoreDraft(page, "Warmer greeting");
  await page.getByRole("searchbox", { name: "Search by wording or key" }).fill(GREETING);
  await page.getByRole("link", { name: "Hello, {name}" }).click();
  const editor = page.getByRole("dialog", { name: "Edit content" });
  await editor
    .getByRole("textbox", { name: `Wording in version ${number}` })
    .fill("Welcome back, {name}");
  await editor.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(`Content entry saved to version ${number}`)).toBeVisible();

  await publish(page, number);

  await switchTo(page, /Nova New/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Welcome back, Nova" })).toBeVisible();
});

test("a new draft starts from the live wording, and publishing it reset brings back the default", async ({
  page,
  stack,
}) => {
  await publishGreeting(
    invokerAs(PersonaKey.Admin, stack.apiUrl),
    "Warmer greeting",
    "Welcome back, {name}",
  );
  await page.goto("/");
  await switchTo(page, /Alex Admin/);
  await expect(page.getByRole("heading", { level: 1, name: "Welcome back, Alex" })).toBeVisible();
  await openCoreVersions(page);
  const next = await openNewCoreDraft(page, "Default greeting");
  await page.getByRole("checkbox", { name: "Customized only" }).check();
  await page.getByRole("link", { name: "Welcome back, {name}" }).click();
  await page
    .getByRole("dialog", { name: "Edit content" })
    .getByRole("button", { name: "Reset to default" })
    .click();
  await expect(page.getByText("Customization removed; default wording applies")).toBeVisible();
  await publish(page, next);

  await switchTo(page, /Nova New/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova" })).toBeVisible();
});

test("making a past version live brings it back as it was, view-only, and a user sees it on their next load", async ({
  page,
  stack,
}) => {
  const invoke = invokerAs(PersonaKey.Admin, stack.apiUrl);
  const number = await publishGreeting(invoke, "Warmer greeting", "Welcome back, {name}");
  await publishGreeting(invoke, "Default greeting", null);
  await page.goto("/");
  await switchTo(page, /Alex Admin/);
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Alex" })).toBeVisible();

  await makeLive(page, number);
  await openVersion(page, number);
  await expect(page.getByText(`Version ${number} is view-only`)).toBeVisible();
  await page.getByRole("link", { name: "Welcome back, {name}" }).click();
  const entry = page.getByRole("dialog", { name: "Content entry" });
  await expect(entry.getByRole("textbox")).toHaveCount(0);
  await expectNoAxeViolations(page);
  await entry.getByRole("button", { name: "Close" }).click();
  // Closing went back to the list, so Back leaves it rather than landing on the same list.
  await expect(entry).toHaveCount(0);
  await expect(page).not.toHaveURL(/entry=/);
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Core versions" })).toBeVisible();

  await switchTo(page, /Nova New/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Welcome back, Nova" })).toBeVisible();
});
