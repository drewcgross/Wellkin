import { expect, type Locator, type Page } from "@playwright/test";

/**
 * The Measurements catalogue, browsing every measurement: it opens on Recorded for a user with readings,
 * and specs share Nova's data, so whether Nova has any depends on which specs ran first.
 */
export async function catalogueOfAll(page: Page) {
  const catalogue = page.getByRole("navigation", { name: "Measurements" });
  await catalogue.getByRole("button", { name: "All", exact: true }).click();
  return catalogue;
}

/** Opens a measurement's detail from the catalogue: the Measurements tab chooses none for the user. */
export async function openMeasurement(page: Page, name: string) {
  const catalogue = await catalogueOfAll(page);
  await catalogue.getByRole("link", { name: new RegExp(`^${name}`) }).click();
}

/** Opens the catalogue's Filters, behind which sit category, origin and tracking group. */
export const openFilters = (catalogue: Locator) =>
  catalogue.getByRole("button", { name: "Filters", exact: true }).click();

/**
 * A row of a readings list led by its date, then text matching `rest`. The date reads "Dec 14",
 * with its year only when that is not the current year on the app's real clock ("Jan 15, 2026").
 */
export const dated = (rest: RegExp) =>
  new RegExp(String.raw`^[A-Z][a-z]{2} \d{1,2}(?:, \d{4})?` + rest.source);

/**
 * A scale value as its text content holds it: shown "4 / 5", then the visually hidden copy a
 * screen reader reads instead, "4 out of 5".
 */
export const scaleValue = (value: number, max: number) => `${value} / ${max}${value} out of ${max}`;

/** A measurement detail's headline row: "Latest reading", with the day it was taken across from it. */
const latestRow = (detail: Locator) =>
  detail.getByText("Latest reading", { exact: true }).locator("xpath=..");

/** The day a measurement detail's latest reading was taken, as its headline shows it. */
export const latestDate = (detail: Locator) => latestRow(detail).locator("time");

/**
 * A measurement detail's headline value, under "Latest reading": its number and unit, set apart, read
 * as one ("81.6 kg", "99.1°F").
 */
export const latestValue = (detail: Locator) =>
  latestRow(detail).locator("xpath=following-sibling::p[1]");

/** One of Biometrics' module tabs, shown on every Biometrics page. */
export const biometricsTab = (
  page: Page,
  name: "Overview" | "Measurements" | "History" | "Groups",
) => page.getByRole("navigation", { name: "Biometrics" }).getByRole("link", { name, exact: true });

/**
 * The main action ("Start check-in", "View measurements") of the check-in or tracking group named
 * `group` on the Groups tab. Every group's action reads the same; its name sits beside it.
 */
export const groupMainAction = (page: Page, group: string, action: string) =>
  page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { level: 3, name: group, exact: true }) })
    .getByRole("link", { name: action, exact: true });

/** The recording sheet, open over the current page. */
export const recordingSheet = (page: Page, name: string) => page.getByRole("dialog", { name });

/**
 * Records one value of the measurement whose page is showing, through its "Record reading" action
 * and the recording sheet, and waits for the sheet to close.
 */
export async function recordFromDetail(
  page: Page,
  measurement: string,
  value: string,
  options: { note?: string; date?: string } = {},
) {
  await page.getByRole("link", { name: "Record reading", exact: true }).click();
  const sheet = recordingSheet(page, measurement);
  await sheet.getByRole("textbox", { name: measurement, exact: true }).fill(value);
  if (options.note !== undefined) {
    await sheet.getByRole("button", { name: "Add a note" }).click();
    await sheet.getByRole("textbox", { name: "Note (optional)" }).fill(options.note);
  }
  if (options.date !== undefined) {
    await sheet.getByRole("button", { name: "Change" }).click();
    await sheet.getByLabel("Date").fill(options.date);
  }
  await sheet.getByRole("button", { name: "Save" }).click();
  await expect(sheet).toBeHidden();
}

/**
 * The reading rows (not the header row) of a measurement's readings table. A row's text runs date
 * (with its time on a day of several readings), value, then note.
 */
export const readingRows = (readings: Locator) =>
  readings.getByRole("row").filter({ has: readings.page().getByRole("cell") });

/**
 * Opens the ⋯ menu of the reading whose value is `value`, once the chart above the readings shows
 * its points or that the range has none. The chart loads apart from the readings: a menu opened
 * before it arrives moves down with its button as the chart pushes the row, and can end up below
 * the screen, where Playwright cannot scroll it into view (#196).
 */
export async function openReadingActions(readings: Locator, value: string) {
  const chart = readings.page().getByRole("region", { name: / over time$/ });
  await expect(
    chart.getByRole("definition").or(chart.getByText("No readings in this period.")).first(),
  ).toBeVisible();
  await readings
    .getByRole("button", { name: `Actions for ${value} on ` })
    .first()
    .click();
}

/** Chooses Correct or Remove from the ⋯ menu of the reading whose value is `value`. */
export async function readingAction(
  readings: Locator,
  value: string,
  action: "Correct" | "Remove",
) {
  await openReadingActions(readings, value);
  await readings.page().getByRole("menuitem", { name: action }).click();
}

/** Chooses an action from the ⋯ menu of the check-in or tracking group named `name`. */
export async function groupAction(
  page: Page,
  name: string,
  action: "Edit" | "Move up" | "Move down" | "Delete",
) {
  await page.getByRole("button", { name: `Actions for ${name}`, exact: true }).click();
  await page.getByRole("menuitem", { name: action }).click();
}
