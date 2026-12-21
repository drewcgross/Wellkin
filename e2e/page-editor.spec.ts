import { expect, type Page, test } from "./fixtures.ts";
import { firstNameOf } from "./greeting.ts";
import { expectNoAxeViolations } from "./axe.ts";
import { openVersion } from "./content-studio.ts";
import { restoreContentAfterEach } from "./restore.ts";
import { rail } from "./frame.ts";

// Each journey puts content back after, and none relies on another's draft, so they can run on
// different workers at once.
test.describe.configure({ mode: "parallel" });
restoreContentAfterEach();

async function switchTo(page: Page, name: string) {
  await page.getByRole("button", { name: /^DEV · / }).click();
  await page
    .getByRole("tabpanel", { name: "Users" })
    .getByRole("button", { name: new RegExp(name) })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: `Hello, ${firstNameOf(name)}` }),
  ).toBeVisible();
}

const tabs = (page: Page) => page.getByRole("navigation", { name: "Biometrics" });
const dockOf = (page: Page) => page.getByRole("complementary", { name: "Page editor" });

async function administration(page: Page, item: string) {
  await page.getByRole("banner").getByRole("button", { name: "Administration" }).click();
  await page.getByRole("menuitem", { name: item }).click();
}

/** In the dock, opens the editor for the page's content entry `key`. */
async function edit(page: Page, key: string) {
  await dockOf(page)
    .getByRole("group", { name: "Page content" })
    .getByRole("button")
    .filter({ hasText: key })
    .click();
}

// By keyboard: the dev user switcher's badge sits over the dock's bottom corner.
const save = (page: Page) => dockOf(page).getByRole("button", { name: "Save" }).press("Enter");

test("an administrator edits a page's text in place, in a draft of the page's owner", async ({
  page,
}) => {
  await page.goto("/");
  await switchTo(page, "Alex Admin");
  await rail(page).getByRole("link", { name: "Biometrics" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Biometrics" })).toBeVisible();

  // The dock edits nothing until a draft is chosen or created.
  await administration(page, "Edit this page");
  const dock = dockOf(page);
  await expect(dock.getByText("Owner: Biometrics")).toBeVisible();
  await expect(dock.getByRole("group", { name: "Page content" })).toHaveCount(0);
  await dock.getByRole("button", { name: "New draft" }).click();
  const sheet = page.getByRole("dialog", { name: "New draft for Biometrics" });
  await sheet.getByRole("textbox", { name: "Description (optional)" }).fill("Edited in place");
  await sheet.getByRole("button", { name: "Create draft" }).click();
  const editing = dock.getByText(/^Editing version \d+$/);
  await expect(editing).toBeVisible();
  const number = (await editing.textContent())?.replace("Editing version ", "") ?? "";
  await expectNoAxeViolations(page);

  // A saved edit shows on the page at once.
  await edit(page, "modules.biometrics.tabs.history");
  await dock.getByRole("textbox", { name: `Wording in version ${number}` }).fill("Past readings");
  await save(page);
  await expect(tabs(page).getByRole("link", { name: "Past readings" })).toBeVisible();

  // The dock stays open on the owner's other pages.
  await tabs(page).getByRole("link", { name: "Measurements" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Measurements" })).toBeVisible();
  await expect(dock).toBeVisible();

  // An unsaved edit asks before leaving, inside the dock; saving it doesn't.
  await edit(page, "modules.biometrics.tabs.groups");
  await dock.getByRole("textbox", { name: `Wording in version ${number}` }).fill("Groupings");
  await rail(page).getByRole("link", { name: "Goals" }).click();
  const warning = dock.getByRole("region", { name: "Discard unsaved edit?" });
  await warning.getByRole("button", { name: "Keep editing" }).click();
  await expect(tabs(page)).toBeVisible();
  await save(page);
  await expect(tabs(page).getByRole("link", { name: "Groupings" })).toBeVisible();

  // Another owner's page closes the dock, and its draft wording with it.
  await rail(page).getByRole("link", { name: "Goals" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Goals" })).toBeVisible();
  await expect(warning).toHaveCount(0);
  await expect(dock).toHaveCount(0);
  await rail(page).getByRole("link", { name: "Biometrics" }).click();
  await expect(tabs(page).getByRole("link", { name: "History" })).toBeVisible();

  // The saved edit is in the draft in the Content Studio.
  await administration(page, "Content Studio");
  await page
    .getByRole("list", { name: "Content owners" })
    .getByRole("link", { name: "Biometrics", exact: true })
    .click();
  await openVersion(page, number);
  await page
    .getByRole("searchbox", { name: "Search by wording or key" })
    .fill("modules.biometrics.tabs.history");
  await expect(
    page
      .getByRole("table", { name: "Content entries" })
      .getByRole("link", { name: "Past readings", exact: true }),
  ).toBeVisible();
});

test("an administrator picks text from the page without acting, and switches to another owner", async ({
  page,
}) => {
  await page.goto("/");
  await switchTo(page, "Alex Admin");
  await rail(page).getByRole("link", { name: "Biometrics" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Biometrics" })).toBeVisible();
  const url = page.url();

  // One of Biometrics' existing drafts: choosing it creates nothing.
  await administration(page, "Edit this page");
  const dock = dockOf(page);
  const drafts = dock.getByRole("combobox", { name: "Draft" });
  const draft = await drafts.locator("option:not([disabled])").first().textContent();
  await drafts.selectOption({ label: draft ?? "" });
  await dock.getByRole("button", { name: "Edit this draft" }).click();
  const number = /^Version (\d+)/.exec(draft ?? "")?.[1] ?? "";

  // Picking the Record link opens its content entry; the link doesn't go anywhere.
  await dock.getByRole("button", { name: "Select text on the page" }).click();
  await page.getByRole("main").getByRole("link", { name: "Record", exact: true }).click();
  await expect(dock.getByRole("textbox", { name: `Wording in version ${number}` })).toHaveValue(
    "Record",
  );
  await expect(dock.getByText("modules.biometrics.record", { exact: true })).toBeVisible();
  expect(page.url()).toBe(url);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await dock.getByRole("button", { name: "Cancel" }).press("Enter");

  // Core's text on the page is read-only until the dock switches to core, on the same page.
  const core = dock
    .getByRole("region", { name: "Other content owners on this page" })
    .getByRole("group", { name: "Core" });
  await core.getByText("Core", { exact: true }).click();
  await expect(core.getByText("core.nav.home", { exact: true })).toBeVisible();
  await expectNoAxeViolations(page);
  await core.getByRole("button", { name: "Switch to this owner" }).click();
  await expect(dock.getByText("Owner: Core")).toBeVisible();
  await expect(dock.getByRole("group", { name: "Page content" })).toHaveCount(0);
  await expect(
    dock.getByText("Choose a draft to save edits to, or create one.", { exact: false }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Biometrics" })).toBeVisible();
  expect(page.url()).toBe(url);
});

test("an administrator publishes the draft they edited in place, and a user sees it on their next load", async ({
  page,
}) => {
  test.slow();
  await page.goto("/");
  await switchTo(page, "Alex Admin");
  await administration(page, "Edit this page");
  const dock = dockOf(page);
  await expect(dock.getByText("Owner: Core")).toBeVisible();
  await dock.getByRole("button", { name: "New draft" }).click();
  const sheet = page.getByRole("dialog", { name: "New draft for Core" });
  await sheet.getByRole("textbox", { name: "Description (optional)" }).fill("Published in place");
  await sheet.getByRole("button", { name: "Create draft" }).click();
  const editing = dock.getByText(/^Editing version \d+$/);
  await expect(editing).toBeVisible();
  const number = (await editing.textContent())?.replace("Editing version ", "") ?? "";

  await edit(page, "core.home.greeting");
  await dock
    .getByRole("textbox", { name: `Wording in version ${number}` })
    .fill("Good to see you, {name}");
  await save(page);

  // Publish asks first, through the same confirmation as the Content Studio.
  await dock.getByRole("button", { name: "Publish" }).press("Enter");
  const publish = page.getByRole("dialog", { name: `Publish version ${number} for Core` });
  await expect(publish.getByRole("definition").last()).toHaveText("1");
  await expectNoAxeViolations(page);
  await publish.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText(`Version ${number} is live for Core`)).toBeVisible();

  await page.getByRole("button", { name: /^DEV · / }).click();
  await page
    .getByRole("tabpanel", { name: "Users" })
    .getByRole("button", { name: /Nova New/ })
    .click();
  await page.reload();
  await expect(
    page.getByRole("heading", { level: 1, name: "Good to see you, Nova" }),
  ).toBeVisible();
});
