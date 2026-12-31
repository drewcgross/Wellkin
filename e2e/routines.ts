import { expect, type Page } from "@playwright/test";

/** Saves the routine open in the editor, and waits until it says so. */
export async function saveRoutine(page: Page) {
  // By keyboard: in development the persona button lies over the save bar's corner.
  await page.getByRole("button", { name: "Save", exact: true }).press("Enter");
  await expect(page.getByText("Routine saved")).toBeVisible();
}
