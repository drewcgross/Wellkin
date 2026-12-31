import { expect, type Page } from "@playwright/test";

/** Saves the routine open in the editor, and waits until it says so and has its own address. */
export async function saveRoutine(page: Page) {
  // By keyboard: in development the persona button lies over the save bar's corner.
  await page.getByRole("button", { name: "Save", exact: true }).press("Enter");
  await expect(page.getByText("Routine saved")).toBeVisible();
  // A new routine's address changes just after the message, and journeys come back to it.
  await expect(page).toHaveURL(/\/training\/routines\/[0-9a-f-]{36}\/edit(?:#.*)?$/u);
}
