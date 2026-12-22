import { randomUUID } from "node:crypto";
import { fixedClock, newEntityId } from "@wellkin/core";
import { PersonaKey } from "@wellkin/dev-seed";
import { expectNoAxeViolations } from "./axe.ts";
import { expect, test } from "./fixtures.ts";
import { invokerAs } from "./invoke.ts";
import { solidPng } from "./pictures.ts";
import { restoreTrainingAfterEach } from "./restore.ts";

// A user defines an exercise of their own, edits it, retires it and restores it, and copies one.
// Exercises cannot be deleted, so each journey's are retired after it and their names are the
// journey's own.
test.describe("private exercises", () => {
  restoreTrainingAfterEach(PersonaKey.New);

  test("create, edit, retire, show retired and restore an exercise", async ({ page }) => {
    const name = `Wall sit ${randomUUID().slice(0, 8)}`;
    await page.goto("/training/exercises");
    const library = page.getByRole("navigation", { name: "Exercises" });
    await library.getByRole("link", { name: "New exercise" }).click();

    const form = page.getByRole("form", { name: "New exercise" });
    await form.getByRole("textbox", { name: "Name" }).fill(name);
    await form.getByRole("combobox", { name: "Activity" }).selectOption("Strength");
    await form.getByRole("combobox", { name: "Quadriceps" }).selectOption("Primary");
    await form.getByRole("radio", { name: "No equipment" }).check();
    await form.getByRole("checkbox", { name: "Hold" }).check();
    await expectNoAxeViolations(page);
    await form.getByRole("button", { name: "Add exercise" }).click();

    const detail = page.getByRole("region", { name });
    await expect(detail.getByText("Your exercise")).toBeVisible();
    await expect(detail.locator("dd", { hasText: /^Hold$/ })).toBeVisible();
    await expect(library.getByRole("link", { name: new RegExp(`^${name}`) })).toContainText(
      "No equipment",
    );

    // No description yet: adding one edits the exercise, then comes back to it.
    await detail.getByRole("link", { name: "Add a description" }).click();
    const edit = page.getByRole("form", { name: "Edit exercise" });
    await expect(edit.getByRole("textbox", { name: "Name" })).toHaveValue(name);
    await edit.getByRole("textbox", { name: "Description" }).fill("Back flat to the wall.");
    await edit.getByRole("button", { name: "Save" }).click();
    await expect(detail.getByText("Back flat to the wall.")).toBeVisible();

    await detail.getByRole("button", { name: `Actions for ${name}` }).click();
    await page.getByRole("menuitem", { name: "Retire" }).click();
    await expect(detail.getByText(/^Retired: it isn't listed/)).toBeVisible();
    await expect(library.getByRole("link", { name: new RegExp(`^${name}`) })).toHaveCount(0);

    // Behind Filters. The address holds the choice, so the box shows it once the address has changed.
    await library.getByRole("button", { name: "Filters", exact: true }).click();
    const showRetired = library.getByRole("checkbox", { name: "Show retired" });
    await showRetired.click();
    await expect(page).toHaveURL(/\?retired=1$/);
    await expect(showRetired).toBeChecked();
    await expect(library.getByRole("link", { name: new RegExp(`^${name}`) })).toContainText(
      "Retired",
    );
    await expectNoAxeViolations(page);

    await detail.getByRole("button", { name: "Restore" }).click();
    await expect(detail.getByRole("button", { name: `Actions for ${name}` })).toBeVisible();
    await showRetired.click();
    await expect(showRetired).not.toBeChecked();
    await expect(library.getByRole("link", { name: new RegExp(`^${name}`) })).not.toContainText(
      "Retired",
    );
  });

  test("equipment an administrator adds is offered in the editor", async ({ page, stack }) => {
    // Unique per run: it is retired, not deleted, after the test.
    const name = `Sandbag ${randomUUID().slice(0, 8)}`;
    await invokerAs(PersonaKey.Admin, stack.apiUrl)("modules.training.createVocabularyItem", {
      vocabulary: "equipment",
      // Any instant will do: the random bits make each id new.
      id: newEntityId(fixedClock(new Date("2026-01-01T00:00:00.000Z"))),
      name,
    });

    await page.goto("/training/exercises/new");
    const form = page.getByRole("form", { name: "New exercise" });
    await form.getByRole("radio", { name: "Needs equipment" }).check();
    await expect(
      form.getByRole("combobox", { name: "Add equipment" }).getByRole("option", { name }),
    ).toBeAttached();
  });

  test("copy a Wellkin exercise and edit the copy; the original is unchanged", async ({ page }) => {
    const name = `My plank ${randomUUID().slice(0, 8)}`;
    await page.goto("/training/exercises");
    const library = page.getByRole("navigation", { name: "Exercises" });
    await library.getByRole("link", { name: /^Plank/ }).click();
    const plank = page.getByRole("region", { name: "Plank", exact: true });
    await plank.getByRole("button", { name: "Make a copy" }).click();

    // The copy opens in the editor straight away, named as the original.
    const edit = page.getByRole("form", { name: "Edit exercise" });
    await expect(edit.getByRole("textbox", { name: "Name" })).toHaveValue("Plank");
    await expectNoAxeViolations(page);
    await edit.getByRole("textbox", { name: "Name" }).fill(name);
    await edit.getByRole("textbox", { name: "Description" }).fill("On my knees for now.");
    await edit.getByRole("button", { name: "Save" }).click();

    const copy = page.getByRole("region", { name });
    await expect(copy.getByText("Your exercise")).toBeVisible();
    await expect(copy.getByText("On my knees for now.")).toBeVisible();
    await expect(
      copy.getByText("Lift your hips until your shoulders, hips and heels line up."),
    ).toBeVisible();

    await library.getByRole("link", { name: /^Plank/ }).click();
    await expect(plank.getByText("Wellkin exercise")).toBeVisible();
    await expect(
      plank.getByText("A hold with your body straight and still on your forearms and toes."),
    ).toBeVisible();
    await expect(plank.getByText("On my knees for now.")).toHaveCount(0);
  });

  test("add a reference image to an exercise, view it in full and remove it", async ({ page }) => {
    const name = `Pictured plank ${randomUUID().slice(0, 8)}`;
    await page.goto("/training/exercises");
    const library = page.getByRole("navigation", { name: "Exercises" });
    await library.getByRole("link", { name: /^Plank/ }).click();
    await page
      .getByRole("region", { name: "Plank", exact: true })
      .getByRole("button", { name: "Make a copy" })
      .click();
    const edit = page.getByRole("form", { name: "Edit exercise" });
    await edit.getByRole("textbox", { name: "Name" }).fill(name);
    await edit.getByRole("button", { name: "Save" }).click();

    const references = page
      .getByRole("region", { name })
      .getByRole("region", { name: "References" });
    await references.getByRole("button", { name: "Add an image" }).click();
    const adding = page.getByRole("dialog", { name: "Add an image" });
    await expect(adding.getByText(/^Up to 5 images/)).toBeVisible();
    const chooser = page.waitForEvent("filechooser");
    await adding.getByRole("button", { name: "Choose an image" }).click();
    await (await chooser).setFiles({
      name: "plank.png",
      mimeType: "image/png",
      buffer: solidPng(1200, 800, [30, 120, 90]),
    });
    await expect(page.getByText("Image added")).toBeVisible();
    await expect(adding).toBeHidden();
    await expectNoAxeViolations(page);

    await references.getByRole("button", { name: "Image 1 of 1" }).click();
    const viewer = page.getByRole("dialog", { name: `${name}: image 1 of 1` });
    const full = viewer.getByRole("img", { name: "Image 1 of 1" });
    await expect(full).toHaveAttribute("src", /^data:image\/webp;base64,/);
    await expect(full).toHaveAttribute("width", "1200");
    await page.keyboard.press("Escape");

    await references.getByRole("button", { name: "Remove image 1" }).click();
    await page
      .getByRole("alertdialog", { name: "Remove image 1?" })
      .getByRole("button", { name: "Remove image" })
      .click();
    await expect(page.getByText("Image removed")).toBeVisible();
    await expect(references.getByRole("button", { name: /^Image/ })).toHaveCount(0);
  });
});
