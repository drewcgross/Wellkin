import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { biometricsTab } from "./biometrics.ts";

// The measures the expanded catalogue adds are recorded, charted, shown in the user's unit system
// and offered in Goals like the original three.
test.describe("expanded standard catalogue", () => {
  test("blood pressure is two measures, each recorded and charted on its own", async ({ page }) => {
    await page.goto("/biometrics/measures/systolic-blood-pressure");
    const measures = page.getByRole("navigation", { name: "Measures" });
    await expect(measures.getByRole("link", { name: /^Diastolic blood pressure/ })).toBeVisible();

    const detail = page.getByRole("region", { name: "Systolic blood pressure" });
    await expect(detail.getByText("No readings yet")).toBeVisible();
    const form = detail.getByRole("form", { name: "Quick log" });
    await form.getByRole("textbox", { name: "Systolic blood pressure" }).fill("118");
    await form.getByRole("button", { name: "Log reading" }).click();

    await expect(form.getByRole("button", { name: "Saved" })).toBeVisible();
    // The headline comes first; the chart tooltip may repeat the value while the pointer rests on it.
    await expect(detail.getByText("118 mmHg", { exact: true }).first()).toBeVisible();
    const chart = detail.getByRole("region", { name: "Over time" });
    await expect(chart.getByRole("definition").first()).toHaveText(/^118 mmHg on /);
    await expect(
      page.getByRole("region", { name: /Notifications/ }).getByRole("listitem"),
    ).toHaveCSS("opacity", "1");
    await expectNoAxeViolations(page);

    await measures.getByRole("link", { name: /^Diastolic blood pressure/ }).click();
    await expect(
      page.getByRole("region", { name: "Diastolic blood pressure" }).getByText("No readings yet"),
    ).toBeVisible();
  });

  test("body temperature entered in °F reads back in °F for an imperial user", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "DEV · Nova New" }).click();
    await page
      .getByRole("region", { name: "Dev user switcher" })
      .getByRole("button", { name: /Ike Imperial/ })
      .click();
    await expect(
      page.getByRole("heading", { level: 1, name: "Hello, Ike Imperial" }),
    ).toBeVisible();

    await page.getByRole("link", { name: "Biometrics" }).click();
    await biometricsTab(page, "Measures").click();
    await page
      .getByRole("navigation", { name: "Measures" })
      .getByRole("link", { name: /^Body temperature/ })
      .click();
    const detail = page.getByRole("region", { name: "Body temperature" });
    // Seeded: the fever's last reading, entered as 98.7 °F.
    await expect(detail.getByText(/^Latest, /)).toBeVisible();
    const form = detail.getByRole("form", { name: "Quick log" });
    await form.getByRole("textbox", { name: "Body temperature" }).fill("99.1");
    await form.getByRole("button", { name: "Log reading" }).click();

    await expect(form.getByRole("button", { name: "Saved" })).toBeVisible();
    // The headline comes first; the chart tooltip may repeat the value while the pointer rests on it.
    await expect(detail.getByText("99.1°F", { exact: true }).first()).toBeVisible();
    await expectNoAxeViolations(page);
  });

  test("Goals offers the new measures", async ({ page }) => {
    await page.goto("/goals/new");

    await expect(page.getByRole("radio", { name: /^Resting heart rate/ })).toBeVisible();
    await expect(page.getByRole("radio", { name: /^Body temperature/ })).toBeVisible();
  });
});
