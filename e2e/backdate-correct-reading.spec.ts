import { expect, test } from "./fixtures.ts";
import { dated, latestValue, readingAction, readingRows, recordFromDetail } from "./biometrics.ts";

// A backdated entry, a corrected value and a removed duplicate leave the latest value accurate.
// (Each change's history is covered by the capabilities' tests.)
test.describe("backdated entry and correction", () => {
  test("an earlier reading, a corrected value and a removed duplicate keep the latest accurate", async ({
    page,
  }) => {
    await page.goto("/biometrics/measurements/body-fat");
    const detail = page.getByRole("region", { name: "Body fat" });
    const readings = detail.getByRole("region", { name: "Readings" });
    await expect(detail.getByText("No readings yet")).toBeVisible();

    // Today's reading, then the same one again by mistake.
    await recordFromDetail(page, "Body fat", "22");
    await recordFromDetail(page, "Body fat", "22");
    // An earlier observation, entered afterwards: the latest is still today's.
    await recordFromDetail(page, "Body fat", "25", { date: "2026-01-15" });
    await expect(readingRows(readings)).toHaveText([/M22\.0%$/, /M22\.0%$/, dated(/25\.0%$/)]);
    await expect(latestValue(detail)).toHaveText("22.0%");

    // The earlier value was wrong. It is outside the chart's period, which charts today's two.
    await readingAction(detail, "25.0%", "Correct", { charted: 2 });
    const editor = readings.getByRole("form", { name: "Correct reading" });
    await editor.getByRole("textbox", { name: "Body fat" }).fill("24");
    await editor.getByRole("button", { name: "Save" }).click();
    await expect(readingRows(readings)).toHaveText([/M22\.0%$/, /M22\.0%$/, dated(/24\.0%$/)]);

    // Remove the duplicate.
    await readingAction(detail, "22.0%", "Remove", { charted: 2, alike: 2 });
    await page
      .getByRole("alertdialog", { name: "Remove this reading?" })
      .getByRole("button", { name: "Remove" })
      .click();
    await expect(readingRows(readings)).toHaveText([dated(/22\.0%$/), dated(/24\.0%$/)]);
    await expect(latestValue(detail)).toHaveText("22.0%");

    await page.reload();
    await expect(readingRows(readings)).toHaveText([dated(/22\.0%$/), dated(/24\.0%$/)]);
    await expect(latestValue(detail)).toHaveText("22.0%");
    await expect(
      page
        .getByRole("navigation", { name: "Measurements" })
        .getByRole("link", { name: /^Body fat/ }),
    ).toContainText("22.0%");
  });
});
