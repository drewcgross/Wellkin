import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { biometricsTab, groupAction, groupMainAction } from "./biometrics.ts";

// A user configures a tracking group, then views its measurements in Measurements, filtered to it.
// Specs share one seeded database, so the tracking group's name is this run's own.
test.describe("tracking group", () => {
  test("create a tracking group, then view its measurements in its order", async ({ page }) => {
    const name = `Review ${randomUUID().slice(0, 8)}`;
    await page.goto("/biometrics");
    await biometricsTab(page, "Groups").click();
    const groups = page.getByRole("region", { name: "Tracking groups" });
    await expect(groups.getByText("What I review together")).toBeVisible();
    await groups.getByRole("link", { name: "New tracking group" }).click();

    const form = page.getByRole("form", { name: "New tracking group" });
    await form.getByRole("textbox", { name: "Name" }).fill(name);
    const picker = form.getByRole("combobox", { name: "Add a measurement" });
    for (const measurement of ["Waist", "Resting heart rate", "Hips"]) {
      await picker.selectOption(measurement);
      await form.getByRole("button", { name: "Add", exact: true }).click();
    }
    await form.getByRole("button", { name: "Move Hips up" }).click();
    await expectNoAxeViolations(page);
    await form.getByRole("button", { name: "Save tracking group" }).click();

    const members = page.getByRole("list", { name: `Measurements in ${name}` });
    await expect(members.getByRole("listitem")).toHaveText(["Waist", "Hips", "Resting heart rate"]);
    // Axe checks the "saved" toast's contrast once it has faded in.
    await expect(
      page.getByRole("region", { name: /Notifications/ }).getByRole("listitem"),
    ).toHaveCSS("opacity", "1");
    await expectNoAxeViolations(page);

    await groupMainAction(page, name, "View measurements").click();
    await expect(biometricsTab(page, "Measurements")).toHaveAttribute("aria-current", "page");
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

  test("a description shows above its measurements until it is cleared", async ({ page }) => {
    const name = `Described ${randomUUID().slice(0, 8)}`;
    await page.goto("/biometrics/tracking-groups/new");
    const form = page.getByRole("form", { name: "New tracking group" });
    await form.getByRole("textbox", { name: "Name" }).fill(name);
    const description = form.getByRole("textbox", { name: "Description (optional)" });
    await expect(description).toHaveAccessibleDescription(
      "A few words on what it's for, up to 120 characters.",
    );
    await description.fill("How my shape changes");
    await form.getByRole("combobox", { name: "Add a measurement" }).selectOption("Waist");
    await form.getByRole("button", { name: "Add", exact: true }).click();
    await form.getByRole("button", { name: "Save tracking group" }).click();

    const members = page.getByRole("list", { name: `Measurements in ${name}` });
    await expect(page.getByText("How my shape changes")).toBeVisible();
    await expect(members.getByRole("listitem")).toHaveText(["Waist"]);
    await expectNoAxeViolations(page);

    await groupAction(page, name, "Edit");
    const editor = page.getByRole("form", { name: "Edit tracking group" });
    await editor.getByRole("textbox", { name: "Description (optional)" }).fill("");
    await editor.getByRole("button", { name: "Save tracking group" }).click();
    await expect(members.getByRole("listitem")).toHaveText(["Waist"]);
    await expect(page.getByText("How my shape changes")).toHaveCount(0);
  });
});
