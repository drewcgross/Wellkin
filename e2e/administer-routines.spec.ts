import { randomUUID } from "node:crypto";
import { PersonaKey } from "@wellkin/dev-seed";
import { expectNoAxeViolations } from "./axe.ts";
import { expect, type Page, test } from "./fixtures.ts";
import { firstNameOf } from "./greeting.ts";
import { restoreTrainingAfterEach } from "./restore.ts";
import { saveRoutine } from "./routines.ts";

restoreTrainingAfterEach(PersonaKey.Sparse);

async function switchTo(page: Page, name: string) {
  await page.goto("/");
  await page.getByRole("button", { name: /^DEV · / }).click();
  await page
    .getByRole("tabpanel", { name: "Users" })
    .getByRole("button", { name: new RegExp(name) })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: `Hello, ${firstNameOf(name)}` }),
  ).toBeVisible();
}

/** Opens `path` and gives the list of routines there. */
async function routinesAt(page: Page, path: string) {
  await page.goto(path);
  const list = page.getByRole("region", { name: "Routines" });
  await expect(list.getByRole("link", { name: "New routine" })).toBeVisible();
  return list;
}

test("an administrator makes a routine users see, until it is no longer ready", async ({
  page,
}) => {
  // Unique per run: it is retired, not deleted, after the test.
  const name = `Push basics ${randomUUID().slice(0, 8)}`;
  await switchTo(page, "Alex Admin");
  await page.goto("/training/administration");
  await page
    .getByRole("navigation", { name: "Training catalogue" })
    .getByRole("link", { name: "Routines" })
    .click();
  await page.getByRole("link", { name: "New routine" }).click();
  await page.getByRole("textbox", { name: "Routine name" }).fill(name);
  const library = page.getByRole("complementary", { name: "Exercise library" });
  await library.getByRole("searchbox", { name: "Search exercises" }).fill("back squat");
  await library.getByRole("button", { name: "Add Barbell back squat" }).click();
  // The exercise loads before its step shows, and a save takes what is there.
  await expect(page.getByRole("region", { name: "1 Barbell back squat" })).toBeVisible();
  await saveRoutine(page);
  await expectNoAxeViolations(page);

  await switchTo(page, "Sam Sparse");
  const seen = await routinesAt(page, "/training/routines");
  await seen.getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  const opened = page.url();

  // The exercise's page lists it, and leads to where it is changed.
  await switchTo(page, "Alex Admin");
  await page.goto("/training/administration/exercises");
  await page
    .getByRole("navigation", { name: "Exercises" })
    .getByRole("link", { name: /^Barbell back squat/ })
    .click();
  await page.getByRole("list", { name: "Used in routines" }).getByRole("link", { name }).click();
  // The exercise's page has an Edit too.
  await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  await page.getByRole("link", { name: "Edit", exact: true }).click();
  await page.getByRole("button", { name: "Actions for Barbell back squat" }).click();
  await page.getByRole("menuitem", { name: "Remove", exact: true }).click();
  // The menu closes first, then the step goes and there is something to save.
  await expect(page.getByText("Barbell back squat removed")).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).press("Enter");
  const confirm = page.getByRole("alertdialog", { name: "Save and hide from users?" });
  await expect(confirm).toContainText(`${name} won't be ready to use`);
  await confirm.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Routine saved")).toBeVisible();
  const administered = await routinesAt(page, "/training/administration/routines");
  await expect(administered.getByRole("listitem").filter({ hasText: name })).toContainText(
    "Not ready",
  );
  await expectNoAxeViolations(page);

  // It leaves the catalogue; a link the user has still opens it.
  await switchTo(page, "Sam Sparse");
  const left = await routinesAt(page, "/training/routines");
  await expect(left.getByRole("link", { name })).toHaveCount(0);
  await page.goto(opened);
  await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
});
