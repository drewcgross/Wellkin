import { expect, type Page, test } from "@playwright/test";
import { PersonaKey } from "@wellkin/dev-seed";
import { openFromUserMenu } from "./account.ts";
import { expectNoAxeViolations } from "./axe.ts";
import { biometricsTab, latestDate, openMeasurement } from "./biometrics.ts";
import { restoreAccountAfterEach } from "./restore.ts";

// A date with its year only outside the current year, in each format.
const MONTH_FIRST = /^[A-Z][a-z]{2} \d{1,2}(?:, \d{4})?$/;
const DAY_FIRST = /^\d{1,2} [A-Z][a-z]{2}(?: \d{4})?$/;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
// A recording's accessible name: its date, then its time on each clock.
const TWELVE_HOUR = /, \d{1,2}:\d{2} [AP]M$/;
const TWENTY_FOUR_HOUR = /, \d{2}:\d{2}$/;

async function saveFormats(page: Page, dateFormat: string, timeFormat: string) {
  await openFromUserMenu(page, "Preferences");
  await page.getByRole("combobox", { name: "Date format" }).selectOption(dateFormat);
  await page.getByRole("combobox", { name: "Time format" }).selectOption(timeFormat);
  await page.getByRole("button", { name: "Save" }).click();
  // An earlier save's toast may still be showing; this save's is the newest.
  await expect(
    page
      .getByRole("region", { name: /Notifications/ })
      .getByText("Preferences saved")
      .last(),
  ).toBeVisible();
}

/** The newest recording on the History tab, named by when it was taken. */
async function newestRecording(page: Page) {
  await page.getByRole("link", { name: "Biometrics" }).click();
  await biometricsTab(page, "History").click();
  return page.getByRole("article").first();
}

/** The date Weight's detail shows its latest reading on. */
async function latestWeightDate(page: Page) {
  await page.getByRole("link", { name: "Biometrics" }).click();
  await biometricsTab(page, "Measurements").click();
  await openMeasurement(page, "Weight");
  return latestDate(page.getByRole("region", { name: "Weight" }));
}

// Lena Long has a long history of recordings; no other spec reads her dates' format.
restoreAccountAfterEach(PersonaKey.LongHistory);

test("dates and times on Biometrics follow the user's date and time formats", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^DEV · / }).click();
  await page
    .getByRole("tabpanel", { name: "Users" })
    .getByRole("button", { name: /Lena Long/ })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Lena" })).toBeVisible();

  // A new user's formats: month first, 12-hour.
  const recording = await newestRecording(page);
  await expect(recording).toHaveAccessibleName(TWELVE_HOUR);
  // The innermost region holding it: its day.
  const day = page.getByRole("region").filter({ has: recording }).last();
  await expect(day).toHaveAccessibleName(MONTH_FIRST);
  await expect(await latestWeightDate(page)).toHaveText(MONTH_FIRST);

  await saveFormats(page, "day-first", "24h");
  await newestRecording(page);
  await expect(recording).toHaveAccessibleName(TWENTY_FOUR_HOUR);
  await expect(day).toHaveAccessibleName(DAY_FIRST);
  await expectNoAxeViolations(page);
  await expect(await latestWeightDate(page)).toHaveText(DAY_FIRST);

  await saveFormats(page, "iso", "24h");
  await expect(await latestWeightDate(page)).toHaveText(ISO);

  await saveFormats(page, "month-first", "12h");
  await expect(await latestWeightDate(page)).toHaveText(MONTH_FIRST);
});
