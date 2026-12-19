import { expect, test } from "./fixtures.ts";
import { expectNoAxeViolations } from "./axe.ts";
import {
  biometricsTab,
  dated,
  latestValue,
  openMeasurement,
  readingRows,
  recordingSheet,
  latestDate,
} from "./biometrics.ts";
import { rail } from "./frame.ts";

test.describe("record a reading", () => {
  test("a reading recorded from the measurement's detail becomes its latest", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova" })).toBeVisible();

    await rail(page).getByRole("link", { name: "Biometrics" }).click();
    await biometricsTab(page, "Measurements").click();
    await openMeasurement(page, "Weight");
    const detail = page.getByRole("region", { name: "Weight" });
    await expect(detail.getByText("No readings yet")).toBeVisible();
    await expectNoAxeViolations(page);

    await detail.getByRole("link", { name: "Record reading" }).click();
    const sheet = recordingSheet(page, "Weight");
    await expect(sheet.getByRole("textbox", { name: "Weight" })).toHaveValue("");
    await expectNoAxeViolations(page);
    await sheet.getByRole("textbox", { name: "Weight" }).fill("81.6");
    await sheet.getByRole("button", { name: "Save" }).click();

    // The sheet closes on the detail it was opened from, with the catalogue's filter it was opened with.
    await expect(sheet).toBeHidden();
    await expect(page).toHaveURL(/\/biometrics\/measurements\/weight(\?show=all)?$/);
    // The success toast fades in; check contrast once it has settled.
    const toast = page.getByRole("region", { name: /Notifications/ }).getByRole("listitem");
    await expect(toast).toContainText("1 reading saved");
    await expect(toast).toHaveCSS("opacity", "1");
    // The latest value heads the detail and leads today's readings.
    await expect(latestValue(detail)).toHaveText("81.6 kg");
    await expect(latestDate(detail)).toBeVisible();
    const readings = detail.getByRole("region", { name: "Readings" });
    await expect(readingRows(readings)).toHaveText([dated(/81\.6 kg$/)]);
    await expect(
      page.getByRole("navigation", { name: "Measurements" }).getByRole("link", { name: /^Weight/ }),
    ).toContainText("81.6 kg");
    await expectNoAxeViolations(page);

    // It was stored, not just shown: it is still the latest after a reload.
    await page.reload();
    await expect(readingRows(readings)).toHaveText([dated(/81\.6 kg$/)]);
  });
});
