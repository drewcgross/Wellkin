import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { biometricsTab, openMeasure } from "./biometrics.ts";

test.describe("unit system change", () => {
  test("switching to imperial re-renders the latest value and the chart summary", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "DEV · Nova New" }).click();
    await page
      .getByRole("region", { name: "Dev user switcher" })
      .getByRole("button", { name: /Sam Sparse/ })
      .click();
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Sam Sparse" })).toBeVisible();

    await page.getByRole("link", { name: "Biometrics" }).click();
    await biometricsTab(page, "Measures").click();
    await openMeasure(page, "Weight");
    const detail = page.getByRole("region", { name: "Weight" });
    // Sparse's seeded readings sit long before today (the E2E anchor is fixed), so the reading
    // logged here is the only one in the last 3 months.
    await expect(detail.getByText(/^Latest, /)).toBeVisible();
    const form = detail.getByRole("form", { name: "Quick log" });
    await form.getByRole("textbox", { name: "Weight" }).fill("81.6");
    await form.getByRole("button", { name: "Log reading" }).click();

    const chart = detail.getByRole("region", { name: "Over time" });
    await expect(chart.getByText(/^1 reading in the last 3 months, /)).toBeVisible();
    await expect(chart.getByRole("definition").first()).toHaveText(/^81\.6 kg on /);
    // The success toast fades in; check contrast once it has settled.
    await expect(
      page.getByRole("region", { name: /Notifications/ }).getByRole("listitem"),
    ).toHaveCSS("opacity", "1");
    await expectNoAxeViolations(page);

    await page.getByRole("link", { name: "Settings" }).click();
    await page.getByRole("radio", { name: /Imperial/ }).check();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(
      page.getByRole("region", { name: /Notifications/ }).getByText("Settings saved"),
    ).toBeVisible();

    await page.getByRole("link", { name: "Biometrics" }).click();
    await biometricsTab(page, "Measures").click();
    await openMeasure(page, "Weight");
    // The latest value and the readings list.
    await expect(detail.getByText("179.9 lb", { exact: true })).toHaveCount(2);
    await expect(chart.getByRole("definition").first()).toHaveText(/^179\.9 lb on /);
    await expectNoAxeViolations(page);
  });
});
