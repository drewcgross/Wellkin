import { expect, type Locator, type Page } from "@playwright/test";

/** One of Biometrics' module tabs, shown on every Biometrics page. */
export const biometricsTab = (
  page: Page,
  name: "Overview" | "Measures" | "Recordings" | "Check-ins & tracking groups",
) => page.getByRole("navigation", { name: "Biometrics" }).getByRole("link", { name, exact: true });

/** The recording sheet, open over the current page. */
export const recordingSheet = (page: Page, name: string) => page.getByRole("dialog", { name });

/**
 * Records one value of the measure whose detail is showing, through its "Record <measure>" action
 * and the recording sheet, and waits for the sheet to close.
 */
export async function recordFromDetail(
  page: Page,
  measure: string,
  value: string,
  options: { note?: string; date?: string } = {},
) {
  await page.getByRole("link", { name: `Record ${measure}`, exact: true }).click();
  const sheet = recordingSheet(page, `Record ${measure}`);
  await sheet.getByRole("textbox", { name: measure, exact: true }).fill(value);
  if (options.note !== undefined) {
    await sheet.getByRole("button", { name: "Add a note" }).click();
    await sheet.getByRole("textbox", { name: "Note (optional)" }).fill(options.note);
  }
  if (options.date !== undefined) {
    await sheet.getByRole("button", { name: "Change" }).click();
    await sheet.getByLabel("Date").fill(options.date);
  }
  await sheet.getByRole("button", { name: "Save 1 reading" }).click();
  await expect(sheet).toBeHidden();
}

/**
 * The reading rows (not the header row) of a measure's readings table. A row's text runs date
 * (with its time on a day of several readings), value, then note.
 */
export const readingRows = (readings: Locator) =>
  readings.getByRole("row").filter({ has: readings.page().getByRole("cell") });

/** Chooses Correct or Remove from the ⋯ menu of the reading whose value is `value`. */
export async function readingAction(
  readings: Locator,
  value: string,
  action: "Correct" | "Remove",
) {
  await readings
    .getByRole("button", { name: `Actions for ${value} on ` })
    .first()
    .click();
  await readings.page().getByRole("menuitem", { name: action }).click();
}
