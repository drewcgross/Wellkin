import { expect, test } from "./fixtures.ts";
import { expectNoAxeViolations } from "./axe.ts";
import {
  biometricsTab,
  catalogueOfAll,
  latestValue,
  recordFromDetail,
  latestDate,
} from "./biometrics.ts";
import { rail } from "./frame.ts";

// The measurements the expanded catalogue adds are recorded, charted, shown in the user's unit system
// and offered in Goals like the original three.
test.describe("expanded standard catalogue", () => {
  test("blood pressure is two measurements, each recorded and charted on its own", async ({
    page,
  }) => {
    await page.goto("/biometrics/measurements/systolic-blood-pressure");
    const measurements = await catalogueOfAll(page);
    await expect(
      measurements.getByRole("link", { name: /^Diastolic blood pressure/ }),
    ).toBeVisible();

    const detail = page.getByRole("region", { name: "Systolic blood pressure" });
    await expect(detail.getByText("No readings yet")).toBeVisible();
    await recordFromDetail(page, "Systolic blood pressure", "118");

    await expect(latestValue(detail)).toHaveText("118 mmHg");
    const chart = detail.getByRole("region", { name: "Systolic blood pressure over time" });
    await expect(chart.getByRole("definition").first()).toHaveText(/^118 mmHg on /);
    await expect(
      page.getByRole("region", { name: /Notifications/ }).getByRole("listitem"),
    ).toHaveCSS("opacity", "1");
    await expectNoAxeViolations(page);

    await measurements.getByRole("link", { name: /^Diastolic blood pressure/ }).click();
    await expect(
      page.getByRole("region", { name: "Diastolic blood pressure" }).getByText("No readings yet"),
    ).toBeVisible();
  });

  test("body temperature entered in °F reads back in °F for an imperial user", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "DEV · Nova New" }).click();
    await page
      .getByRole("tabpanel", { name: "Users" })
      .getByRole("button", { name: /Ike Imperial/ })
      .click();
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Ike" })).toBeVisible();

    await rail(page).getByRole("link", { name: "Biometrics" }).click();
    await biometricsTab(page, "Measurements").click();
    await page
      .getByRole("navigation", { name: "Measurements" })
      .getByRole("link", { name: /^Body temperature/ })
      .click();
    const detail = page.getByRole("region", { name: "Body temperature" });
    // Seeded: the fever's last reading, entered as 98.7 °F.
    await expect(latestDate(detail)).toBeVisible();
    await recordFromDetail(page, "Body temperature", "99.1");

    await expect(latestValue(detail)).toHaveText("99.1°F");
    await expectNoAxeViolations(page);
  });

  test("Goals offers the new measurements", async ({ page }) => {
    await page.goto("/goals/new");

    await expect(page.getByRole("radio", { name: /^Resting heart rate/ })).toBeVisible();
    await expect(page.getByRole("radio", { name: /^Body temperature/ })).toBeVisible();
  });
});
