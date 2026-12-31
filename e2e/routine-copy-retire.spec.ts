import { randomUUID } from "node:crypto";
import { PersonaKey } from "@wellkin/dev-seed";
import { expectNoAxeViolations } from "./axe.ts";
import { expect, test } from "./fixtures.ts";
import { restoreTrainingAfterEach } from "./restore.ts";

restoreTrainingAfterEach(PersonaKey.New);

test("copy a Wellkin routine, edit the copy, retire it, undo, and restore it later", async ({
  page,
}) => {
  const name = `Hotel circuit ${randomUUID().slice(0, 8)}`;
  const nameOnPage = (routine: string) =>
    page.getByRole("heading", { level: 2, name: routine, exact: true });
  await page.goto("/training/routines");
  const list = page.getByRole("region", { name: "Routines" });
  await list.getByRole("link", { name: "Bodyweight circuit", exact: true }).click();
  await expect(nameOnPage("Bodyweight circuit")).toBeVisible();
  await expect(page.getByRole("link", { name: "Edit", exact: true })).toHaveCount(0);
  const sourcePath = page.url();
  const steps = page.getByRole("region", { name: "Steps" });
  const sourceSteps = await steps.innerText();

  await page.getByRole("button", { name: "Make a copy" }).click();
  await expect(nameOnPage("Bodyweight circuit (copy)")).toBeVisible();
  await expect(page.getByText(/^Copied to your routines\./)).toBeVisible();
  expect(await steps.innerText()).toBe(sourceSteps);
  await expectNoAxeViolations(page);

  await page.getByRole("link", { name: "Edit", exact: true }).click();
  await page.getByRole("textbox", { name: "Routine name" }).fill(name);
  await page
    .getByRole("button", { name: /^Actions for / })
    .first()
    .click();
  await page.getByRole("menuitem", { name: "Remove", exact: true }).click();
  // By keyboard: in development the persona button lies over the save bar's corner.
  await page.getByRole("button", { name: "Save", exact: true }).press("Enter");
  await expect(page.getByText("Routine saved")).toBeVisible();
  const copyPath = page.url().replace(/\/edit$/, "");

  await page.goto(sourcePath);
  await expect(nameOnPage("Bodyweight circuit")).toBeVisible();
  expect(await steps.innerText()).toBe(sourceSteps);

  await page.goto(copyPath);
  await expect(nameOnPage(name)).toBeVisible();
  expect(await steps.innerText()).not.toBe(sourceSteps);
  const retired = page.getByText(/^Retired: it isn't listed with your routines/);
  const retire = async () => {
    await page.getByRole("button", { name: "More actions" }).click();
    await page.getByRole("menuitem", { name: "Retire" }).click();
    await expect(retired).toBeVisible();
  };
  await retire();
  await expectNoAxeViolations(page);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(retired).toHaveCount(0);
  await retire();

  // Out of the list until the user asks for retired ones, and still there to open and restore.
  await page.goto("/training/routines");
  await expect(list.getByRole("link", { name: "Bodyweight circuit", exact: true })).toBeVisible();
  await expect(list.getByRole("link", { name })).toHaveCount(0);
  await page
    .getByRole("region", { name: "Filters" })
    .getByRole("checkbox", { name: "Show retired routines" })
    .click();
  await list.getByRole("link", { name }).click();
  await page.getByRole("button", { name: "Restore" }).click();
  await expect(retired).toHaveCount(0);
  await page.goto("/training/routines");
  await expect(list.getByRole("link", { name })).toBeVisible();
});
