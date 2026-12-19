import { expect, test } from "./fixtures.ts";
import { PersonaKey } from "@wellkin/dev-seed";
import { openFromUserMenu } from "./account.ts";
import { expectNoAxeViolations } from "./axe.ts";
import {
  biometricsTab,
  latestValue,
  openMeasurement,
  recordFromDetail,
  latestDate,
} from "./biometrics.ts";
import { restoreAccountAfterEach } from "./restore.ts";
import { rail } from "./frame.ts";

test.describe("unit system change", () => {
  restoreAccountAfterEach(PersonaKey.Sparse);

  test("switching to imperial re-renders the latest value and the chart summary", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "DEV · Nova New" }).click();
    await page
      .getByRole("tabpanel", { name: "Users" })
      .getByRole("button", { name: /Sam Sparse/ })
      .click();
    await expect(page.getByRole("heading", { level: 1, name: "Hello, Sam" })).toBeVisible();

    await rail(page).getByRole("link", { name: "Biometrics" }).click();
    await biometricsTab(page, "Measurements").click();
    await openMeasurement(page, "Weight");
    const detail = page.getByRole("region", { name: "Weight" });
    // Sparse's seeded readings sit long before today (the E2E anchor is fixed), so the reading
    // logged here is the only one in the last 3 months.
    await expect(latestDate(detail)).toBeVisible();
    await recordFromDetail(page, "Weight", "81.6");

    const chart = detail.getByRole("region", { name: "Weight over time" });
    // The one reading in range is its first, lowest and highest.
    await expect(chart.getByRole("definition")).toHaveText([
      /^81\.6 kg on /,
      /^81\.6 kg on /,
      /^81\.6 kg on /,
    ]);
    // The success toast fades in; check contrast once it has settled.
    await expect(
      page.getByRole("region", { name: /Notifications/ }).getByRole("listitem"),
    ).toHaveCSS("opacity", "1");
    await expectNoAxeViolations(page);

    await openFromUserMenu(page, "Preferences");
    await page.getByRole("radio", { name: /Imperial/ }).check();
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Preferences saved" })).toBeVisible();

    await rail(page).getByRole("link", { name: "Biometrics" }).click();
    await biometricsTab(page, "Measurements").click();
    await openMeasurement(page, "Weight");
    // The latest value and the readings list.
    await expect(latestValue(detail)).toHaveText("179.9 lb");
    await expect(chart.getByRole("definition").first()).toHaveText(/^179\.9 lb on /);
    await expectNoAxeViolations(page);
  });
});
