import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { biometricsTab, openMeasure } from "./biometrics.ts";

test.describe("log a reading", () => {
  test("a reading logged from Quick log becomes the measure's latest", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Nova New" })).toBeVisible();

    await page.getByRole("link", { name: "Biometrics" }).click();
    await biometricsTab(page, "Measures").click();
    await openMeasure(page, "Weight");
    const detail = page.getByRole("region", { name: "Weight" });
    await expect(detail.getByText("No readings yet")).toBeVisible();
    await expectNoAxeViolations(page);

    const form = detail.getByRole("form", { name: "Quick log" });
    await form.getByRole("textbox", { name: "Weight" }).fill("81.6");
    await form.getByRole("button", { name: "Log reading" }).click();

    await expect(form.getByRole("button", { name: "Saved" })).toBeVisible();
    // The success toast fades in; check contrast once it has settled.
    const toast = page.getByRole("region", { name: /Notifications/ }).getByRole("listitem");
    await expect(toast).toContainText("Reading logged");
    await expect(toast).toHaveCSS("opacity", "1");
    // The latest value heads the detail and leads today's readings.
    // The headline comes first; the chart tooltip may repeat the value while the pointer rests on it.
    await expect(detail.getByText("81.6 kg", { exact: true }).first()).toBeVisible();
    await expect(detail.getByText(/^Latest, /)).toBeVisible();
    const readings = detail.getByRole("region", { name: "Readings" });
    await expect(readings.getByRole("listitem")).toHaveText(["81.6 kg"]);
    await expect(
      page.getByRole("navigation", { name: "Measures" }).getByRole("link", { name: /^Weight/ }),
    ).toContainText("81.6 kg");
    await expectNoAxeViolations(page);

    // It was stored, not just shown: it is still the latest after a reload.
    await page.reload();
    await expect(readings.getByRole("listitem")).toHaveText(["81.6 kg"]);
  });
});
