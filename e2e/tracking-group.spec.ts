import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { biometricsTab } from "./biometrics.ts";

// A user configures a tracking group, then views its measures in Measures, filtered to it.
// Specs share one seeded database, so the tracking group's name is this run's own.
test.describe("tracking group", () => {
  test("create a tracking group, then view its measures in its order", async ({ page }) => {
    const name = `Review ${randomUUID().slice(0, 8)}`;
    await page.goto("/biometrics");
    await biometricsTab(page, "Check-ins & tracking groups").click();
    const groups = page.getByRole("region", { name: "Tracking groups" });
    await expect(groups.getByText("What I review together")).toBeVisible();
    await groups.getByRole("link", { name: "New tracking group" }).click();

    const form = page.getByRole("form", { name: "New tracking group" });
    await form.getByRole("textbox", { name: "Name" }).fill(name);
    const picker = form.getByRole("combobox", { name: "Add a measure" });
    for (const measure of ["Waist", "Resting heart rate", "Hips"]) {
      await picker.selectOption(measure);
      await form.getByRole("button", { name: "Add", exact: true }).click();
    }
    await form.getByRole("button", { name: "Move Hips up" }).click();
    await expectNoAxeViolations(page);
    await form.getByRole("button", { name: "Save tracking group" }).click();

    const members = page.getByRole("list", { name: `Measures in ${name}` });
    await expect(members.getByRole("listitem")).toHaveText(["Waist", "Hips", "Resting heart rate"]);
    // Axe checks the "saved" toast's contrast once it has faded in.
    await expect(
      page.getByRole("region", { name: /Notifications/ }).getByRole("listitem"),
    ).toHaveCSS("opacity", "1");
    await expectNoAxeViolations(page);

    await page.getByRole("link", { name: `View measures in ${name}` }).click();
    await expect(biometricsTab(page, "Measures")).toHaveAttribute("aria-current", "page");
    const catalogue = page.getByRole("navigation", { name: "Measurements" });
    await expect(catalogue.getByRole("link", { name: /^Waist/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(catalogue.getByRole("status")).toHaveText("3 measurements");
    await expect(catalogue.getByRole("heading", { level: 2 })).toHaveText([name]);
    const listed = catalogue.getByRole("listitem").getByRole("link");
    await expect(listed).toHaveText([/^Waist/, /^Hips/, /^Resting heart rate/]);

    // Combines with the catalogue filters.
    await catalogue.getByRole("searchbox", { name: "Find a measurement" }).fill("hips");
    await expect(listed).toHaveText([/^Hips/]);
    await expectNoAxeViolations(page);
  });
});
