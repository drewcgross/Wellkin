import { randomUUID } from "node:crypto";
import { PersonaKey } from "@wellkin/dev-seed";
import { expect, type Page, test } from "./fixtures.ts";
import { expectNoAxeViolations } from "./axe.ts";
import { rail } from "./frame.ts";
import { firstNameOf } from "./greeting.ts";
import { invokerAs } from "./invoke.ts";
import { restoreTrainingAfterEach } from "./restore.ts";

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

test.describe("Training catalogue", () => {
  test.describe.configure({ mode: "parallel" });
  restoreTrainingAfterEach(PersonaKey.Sparse);

  test("an administrator adds equipment from the Administration menu", async ({ page }) => {
    await page.goto("/");
    await switchTo(page, "Alex Admin");

    await page.getByRole("banner").getByRole("button", { name: "Administration" }).click();
    await page.getByRole("menuitem", { name: "Training catalogue" }).click();
    await expect(page).toHaveURL(/\/training\/administration\/exercises$/);
    await expect(page.getByRole("heading", { level: 1, name: "Training catalogue" })).toBeVisible();
    // In the normal frame, under Training's rail entry.
    await expect(rail(page).getByRole("link", { name: "Training" })).toHaveAttribute(
      "aria-current",
      "page",
    );

    await page
      .getByRole("navigation", { name: "Training catalogue" })
      .getByRole("link", { name: "Equipment" })
      .click();
    // Unique per run: it is retired, not deleted, after the test.
    const name = `Sandbag ${randomUUID().slice(0, 8)}`;
    await page.getByRole("button", { name: "Add equipment" }).click();
    const dialog = page.getByRole("dialog", { name: "Add equipment" });
    await dialog.getByRole("textbox", { name: "Name" }).fill(name);
    await dialog.getByRole("button", { name: "Add" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("list", { name: "Equipment" }).getByText(name)).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test("an administrator creates, edits, retires and restores a system exercise; users see each change", async ({
    page,
    stack,
  }) => {
    // Unique per run: it is retired, not deleted, after the test.
    const name = `Wall slide ${randomUUID().slice(0, 8)}`;
    const user = invokerAs(PersonaKey.Sparse, stack.apiUrl);
    const usersSee = async () => {
      const { items } = await user("modules.training.listExercises", {});
      return items.find((exercise) => exercise.name === name);
    };
    await page.goto("/");
    await switchTo(page, "Alex Admin");
    await page.goto("/training/administration/exercises");
    const list = page.getByRole("navigation", { name: "Exercises" });
    await list.getByRole("link", { name: "New exercise" }).click();

    const form = page.getByRole("form", { name: "New exercise" });
    await form.getByRole("textbox", { name: "Name" }).fill(name);
    await form.getByRole("button", { name: "Add exercise" }).click();
    // A system exercise needs its activity and whether it needs equipment.
    await expect(form.getByRole("combobox", { name: "Activity" })).toHaveAccessibleDescription(
      "Choose the activity.",
    );
    await form.getByRole("combobox", { name: "Activity" }).selectOption("Mobility");
    await form.getByRole("radio", { name: "No equipment" }).check();
    await form.getByRole("button", { name: "Add exercise" }).click();

    const detail = page.getByRole("region", { name });
    await expect(detail.getByText("Wellkin exercise")).toBeVisible();
    await expect(page).toHaveURL(/\/training\/administration\/exercises\/[0-9a-f-]+$/);
    expect(await usersSee()).toMatchObject({ origin: "system", retiredAt: null });

    await detail.getByRole("link", { name: "Edit" }).click();
    const edit = page.getByRole("form", { name: "Edit exercise" });
    await edit.getByRole("textbox", { name: "Description" }).fill("Slide your arms up the wall.");
    await edit.getByRole("button", { name: "Save" }).click();
    await expect(detail.getByText("Slide your arms up the wall.")).toBeVisible();
    await expectNoAxeViolations(page);

    await detail.getByRole("button", { name: `Actions for ${name}` }).click();
    await page.getByRole("menuitem", { name: "Retire" }).click();
    // It says what retiring does before anything changes.
    const confirm = page.getByRole("alertdialog", { name: `Retire ${name}?` });
    await expect(confirm).toContainText("It leaves every user's library at once.");
    await confirm.getByRole("button", { name: "Retire" }).click();
    await expect(detail.getByRole("button", { name: "Restore" })).toBeVisible();
    await expect(list.getByRole("link", { name: new RegExp(`^${name}`) })).toHaveCount(0);
    expect(await usersSee()).toBeUndefined();

    await list.getByRole("button", { name: "Filters", exact: true }).click();
    await list.getByRole("checkbox", { name: "Show retired" }).click();
    await expect(list.getByRole("link", { name: new RegExp(`^${name}`) })).toContainText("Retired");
    await detail.getByRole("button", { name: "Restore" }).click();
    await expect(detail.getByRole("button", { name: `Actions for ${name}` })).toBeVisible();
    expect(await usersSee()).toMatchObject({ origin: "system", retiredAt: null });

    // The user opens it in their library, as edited.
    await switchTo(page, "Sam Sparse");
    await page.goto("/training/exercises");
    await page
      .getByRole("navigation", { name: "Exercises" })
      .getByRole("link", { name: new RegExp(`^${name}`) })
      .click();
    await expect(
      page.getByRole("region", { name }).getByText("Slide your arms up the wall."),
    ).toBeVisible();
  });

  test("someone who isn't an administrator finds nothing at its address", async ({ page }) => {
    await page.goto("/");
    await switchTo(page, "Sam Sparse");

    await page.goto("/training/administration/equipment");

    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Equipment" })).toHaveCount(0);
  });
});
