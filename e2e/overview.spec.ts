import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./axe.ts";
import { biometricsTab } from "./biometrics.ts";

// Biometrics opens on Overview: the user starts a check-in from its invitation and finds the
// recording among the recent ones. Specs share Nova's data, so the recording is found by its note.
test.describe("overview", () => {
  test("land on Overview, start a check-in, then see it among the recent recordings", async ({
    page,
  }) => {
    const note = `Overview ${randomUUID().slice(0, 8)}`;
    await page.goto("/");
    await page.getByRole("link", { name: "Biometrics" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Biometrics" })).toBeVisible();
    await expect(biometricsTab(page, "Overview")).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("region", { name: "Your check-ins" })).toBeVisible();
    await expect(page.getByRole("main")).not.toContainText(/missed|overdue|streak/i);
    await expectNoAxeViolations(page);

    await page
      .getByRole("region", { name: "Ready to check in?" })
      .getByRole("link", { name: "Start Daily check-in" })
      .click();
    const form = page.getByRole("form", { name: "Daily check-in" });
    await form.getByRole("textbox", { name: "Weight" }).fill("72.4");
    await form.getByRole("textbox", { name: "Note (optional)" }).fill(note);
    await form.getByRole("button", { name: "Save recording" }).click();
    await expect(page.getByRole("region", { name: "Weight" })).toBeVisible();

    await biometricsTab(page, "Overview").click();
    const recent = page.getByRole("region", { name: "Recent recordings" });
    const newest = recent.getByRole("listitem").first();
    await expect(newest).toContainText(/Weight\s*72\.4 kg/);
    await expectNoAxeViolations(page);

    await newest.getByRole("link").click();
    await expect(page.getByRole("heading", { level: 1, name: "Recording history" })).toBeVisible();
    await expect(biometricsTab(page, "Recordings")).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("article").filter({ hasText: note })).toContainText(
      /Weight\s*72\.4 kg/,
    );
  });
});
