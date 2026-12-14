import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";

// Requirements §4 scenario 5, without the dashboard card (out of scope, BIO-015): a user
// configures a tracking group and filters the measure list by it. Specs share one seeded
// database, so the group's name is this run's own.
test.describe("tracking group", () => {
  test("create a group, then filter the measure list by it in the group's order", async ({
    page,
  }) => {
    const name = `Review ${randomUUID().slice(0, 8)}`;
    await page.goto("/biometrics");
    await page.getByRole("link", { name: "Tracking groups" }).click();
    await page.getByRole("link", { name: "New tracking group" }).click();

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

    await page.getByRole("link", { name: "Biometrics", exact: true }).first().click();
    const catalogue = page.getByRole("navigation", { name: "Measures" });
    await catalogue.getByRole("combobox", { name: "Tracking group" }).selectOption(name);
    await expect(catalogue.getByRole("status")).toHaveText("3 measures");
    await expect(catalogue.getByRole("heading", { level: 2 })).toHaveText([name]);
    await expect(catalogue.getByRole("link")).toHaveText([
      /^Waist/,
      /^Hips/,
      /^Resting heart rate/,
    ]);

    // Combines with the catalogue filters.
    await catalogue.getByRole("searchbox", { name: "Search measures" }).fill("hips");
    await expect(catalogue.getByRole("link")).toHaveText([/^Hips/]);
    await expectNoAxeViolations(page);
  });
});
