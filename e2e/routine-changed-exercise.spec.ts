import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { PersonaKey } from "@wellkin/dev-seed";
import { expectNoAxeViolations } from "./axe.ts";
import { expect, test } from "./fixtures.ts";
import { restoreTrainingAfterEach } from "./restore.ts";

// An exercise changes and then retires under a routine that uses it: the routine keeps it as it
// was until its owner says otherwise. The exercise is retired after the journey, as others are.
restoreTrainingAfterEach(PersonaKey.New);

async function save(page: Page) {
  // By keyboard: in development the persona button lies over the save bar's corner.
  await page.getByRole("button", { name: "Save", exact: true }).press("Enter");
  await expect(page.getByText("Routine saved")).toBeVisible();
}

test("a changed exercise is reviewed, and a retired one replaced", async ({ page }) => {
  const suffix = randomUUID().slice(0, 8);
  const exercise = `Step-up ${suffix}`;
  const routine = `Stairs ${suffix}`;
  await page.goto("/training/exercises/new");
  const form = page.getByRole("form", { name: "New exercise" });
  await form.getByRole("textbox", { name: "Name" }).fill(exercise);
  await form.getByRole("combobox", { name: "Activity" }).selectOption("Strength");
  await form.getByRole("checkbox", { name: "Repetitions" }).check();
  await form.getByRole("checkbox", { name: "Reps in reserve" }).check();
  await form.getByRole("button", { name: "Add exercise" }).click();
  const detail = page.getByRole("region", { name: exercise });
  await expect(detail.getByText("Your exercise")).toBeVisible();
  const exercisePath = page.url();

  await page.goto("/training/routines");
  await page.getByRole("link", { name: "New routine" }).click();
  await page.getByRole("textbox", { name: "Routine name" }).fill(routine);
  const library = page.getByRole("complementary", { name: "Exercise library" });
  await library.getByRole("searchbox", { name: "Search exercises" }).fill(exercise);
  await library.getByRole("button", { name: `Add ${exercise}` }).click();
  const step = page.getByRole("region", { name: `1 ${exercise}` });
  await step.getByRole("textbox", { name: "Reps", exact: true }).fill("12");
  await step.getByRole("textbox", { name: "RIR" }).fill("2");
  await save(page);
  const editorPath = page.url();

  await page.goto(exercisePath);
  await detail.getByRole("link", { name: "Edit", exact: true }).click();
  const edit = page.getByRole("form", { name: "Edit exercise" });
  await edit.getByRole("checkbox", { name: "Reps in reserve" }).uncheck();
  await edit.getByRole("button", { name: "Save" }).click();
  await expect(detail.getByText("Your exercise")).toBeVisible();

  await page.goto(editorPath);
  await expect(step.getByRole("textbox", { name: "RIR" })).toHaveValue("2");
  // A copy waits for its own review, and keeps waiting once the original is updated and saved.
  await step.getByRole("button", { name: `Actions for ${exercise}` }).click();
  await page.getByRole("menuitem", { name: "Duplicate" }).click();
  const copy = page.getByRole("region", { name: `2 ${exercise}` });
  await expect(copy.getByRole("textbox", { name: "RIR" })).toHaveValue("2");
  await step.getByRole("button", { name: "Review changes" }).click();
  const review = page.getByRole("dialog", { name: `Review changes to ${exercise}` });
  await expect(review.getByText("Reps in reserve: 2")).toBeVisible();
  await expectNoAxeViolations(page);
  await review.getByRole("button", { name: "Use current" }).click();
  await save(page);
  await page.reload();
  await expect(step.getByRole("textbox", { name: "Reps", exact: true })).toHaveValue("12");
  await expect(step.getByRole("textbox", { name: "RIR" })).toHaveCount(0);
  await expect(step.getByRole("button", { name: "Review changes" })).toHaveCount(0);
  await expect(copy.getByRole("textbox", { name: "RIR" })).toHaveValue("2");
  await expect(copy.getByRole("button", { name: "Review changes" })).toBeVisible();
  await copy.getByRole("button", { name: `Actions for ${exercise}` }).click();
  await page.getByRole("menuitem", { name: "Remove", exact: true }).click();
  await save(page);

  await page.goto(exercisePath);
  await detail.getByRole("button", { name: `Actions for ${exercise}` }).click();
  await page.getByRole("menuitem", { name: "Retire" }).click();
  await expect(detail.getByText(/^Retired: it isn't listed/)).toBeVisible();

  // From the routine's page, Replace leads to the step in the editor.
  await page.goto(editorPath.replace(/\/edit$/, ""));
  await expect(page.getByText(/Retired from the library\. It stays here/)).toBeVisible();
  await expectNoAxeViolations(page);
  await page.getByRole("link", { name: "Replace", exact: true }).click();
  await step.getByRole("button", { name: "Replace", exact: true }).click();
  await library.getByRole("searchbox", { name: "Search exercises" }).fill("Push-up");
  await library.getByRole("button", { name: "Replace with Push-up", exact: true }).click();
  const pushUp = page.getByRole("region", { name: "1 Push-up" });
  await expect(pushUp.getByRole("textbox", { name: "Reps", exact: true })).toHaveValue("12");
  await save(page);
  await page.reload();
  await expect(pushUp.getByRole("textbox", { name: "Reps", exact: true })).toHaveValue("12");
  await expect(page.getByText(/Retired from the library/)).toHaveCount(0);
});
