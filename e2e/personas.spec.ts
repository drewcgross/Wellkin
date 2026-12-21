import { expect, test } from "./fixtures.ts";
import { firstNameOf } from "./greeting.ts";
import { expectNoAxeViolations } from "./axe.ts";
import { biometricsTab, openMeasurement, readingRows, latestDate } from "./biometrics.ts";
import { rail } from "./frame.ts";

// Each journey only reads its persona's seeded data, so they can run on different workers at once.
test.describe.configure({ mode: "parallel" });

// Each seeded persona's data loads: Home greets them and Biometrics shows their latest weight.
const personas = [
  { name: "Nova New", weight: null },
  { name: "Sam Sparse", weight: / kg$/ },
  { name: "Lena Long", weight: / kg$/ },
  { name: "Ike Imperial", weight: / lb$/ },
  // Edge's latest weight is the one taken exactly at the anchor.
  { name: "Edie Edge", weight: /^69\.8 kg$/ },
  { name: "Alex Admin", weight: null },
];

test.describe("the dashboard loads for each persona", () => {
  for (const { name, weight } of personas) {
    test(name, async ({ page }) => {
      await page.goto("/");
      await page.getByRole("button", { name: /^DEV · / }).click();
      await page
        .getByRole("tabpanel", { name: "Users" })
        .getByRole("button", { name: new RegExp(name) })
        .click();

      await expect(
        page.getByRole("heading", { level: 1, name: `Hello, ${firstNameOf(name)}` }),
      ).toBeVisible();
      await expectNoAxeViolations(page);

      await rail(page).getByRole("link", { name: "Biometrics" }).click();
      await biometricsTab(page, "Measurements").click();
      await openMeasurement(page, "Weight");
      const detail = page.getByRole("region", { name: "Weight" });
      await expect(detail.getByRole("link", { name: "Record reading" })).toBeVisible();
      // Other journeys log readings as New, so its seeded emptiness is not asserted here.
      if (weight !== null) {
        await expect(latestDate(detail)).toBeVisible();
        await expect(detail.getByText(weight).first()).toBeVisible();
        await expect(
          readingRows(detail.getByRole("region", { name: "Readings" })).first(),
        ).toBeVisible();
      }
      await expectNoAxeViolations(page);
    });
  }
});

test("Long history's goals show as active and past, met and past their deadline", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^DEV · / }).click();
  await page
    .getByRole("tabpanel", { name: "Users" })
    .getByRole("button", { name: /Lena Long/ })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Lena" })).toBeVisible();

  await rail(page).getByRole("link", { name: "Goals" }).click();
  const tabs = page.getByRole("navigation", { name: "Goals" });
  await expect(tabs.getByRole("link", { name: "Active" })).toHaveAccessibleDescription("2");
  await expect(page.getByRole("article", { name: "Body fat" })).toContainText(/Target met/);
  await expect(page.getByRole("article", { name: "Weight" })).toContainText(/Deadline passed/);
  await expectNoAxeViolations(page);

  const past = tabs.getByRole("link", { name: "Past" });
  await expect(past).toHaveAccessibleDescription("2");
  await past.click();
  const rows = page.getByRole("table", { name: "Past goals" }).getByRole("row");
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(1)).toContainText("Not met before closing");
  await expect(rows.nth(2)).toContainText(/First met .*Got there and kept it off\./);
  await expectNoAxeViolations(page);
});

test("Long history's weight shows its recent readings, then pages through the rest in place", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^DEV · / }).click();
  await page
    .getByRole("tabpanel", { name: "Users" })
    .getByRole("button", { name: /Lena Long/ })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Lena" })).toBeVisible();

  await rail(page).getByRole("link", { name: "Biometrics" }).click();
  await biometricsTab(page, "Measurements").click();
  await openMeasurement(page, "Weight");
  const detail = page.getByRole("region", { name: "Weight" });
  // The chart is captioned with the span it covers and how many readings that is.
  const chart = detail.getByRole("region", { name: "Weight over time" });
  // All, as the seeded history may end before the default range.
  await chart.getByRole("button", { name: "All" }).click();
  await expect(chart.getByText(/^\d+ readings: /)).toBeVisible();
  await expect(chart.getByRole("term")).toHaveText(["First", "Lowest", "Highest"]);
  const readings = detail.getByRole("region", { name: "Readings" });
  await expect(readingRows(readings)).toHaveCount(5);
  await expectNoAxeViolations(page);

  await readings.getByRole("button", { name: "View all" }).click();
  await expect(readingRows(readings).nth(5)).toBeVisible();
  const shown = await readingRows(readings).count();
  await readings.getByRole("button", { name: "Show earlier readings" }).click();
  await expect.poll(() => readingRows(readings).count()).toBeGreaterThan(shown);
});
