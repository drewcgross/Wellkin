import { randomUUID } from "node:crypto";
import { expect, test } from "./fixtures.ts";
import { expectNoAxeViolations } from "./axe.ts";
import { biometricsTab, recordingSheet } from "./biometrics.ts";
import { rail } from "./frame.ts";

// Biometrics opens on Overview: the user starts a check-in from its invitation and finds the
// recording among the recent ones. Specs share Nova's data, so the recording is found by its note.
test.describe("overview", () => {
  test("land on Overview, start a check-in, then see it among the recent recordings", async ({
    page,
  }) => {
    const note = `Overview ${randomUUID().slice(0, 8)}`;
    await page.goto("/");
    await rail(page).getByRole("link", { name: "Biometrics" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Biometrics" })).toBeVisible();
    await expect(biometricsTab(page, "Overview")).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("region", { name: "Check-ins" })).toBeVisible();
    await expect(page.getByRole("main")).not.toContainText(/missed|overdue|streak/i);
    await expectNoAxeViolations(page);

    await page
      .getByRole("region", { name: "A moment to check in" })
      .getByRole("link", { name: "Start check-in" })
      .click();
    // The recording sheet opens over Overview, and saving leaves the user there.
    const sheet = recordingSheet(page, "Daily check-in");
    await sheet.getByRole("textbox", { name: "Weight", exact: true }).fill("72.4");
    await sheet.getByRole("button", { name: "Add a note" }).click();
    await sheet.getByRole("textbox", { name: "Note (optional)" }).fill(note);
    await sheet.getByRole("button", { name: "Save" }).click();
    await expect(sheet).toBeHidden();
    await expect(biometricsTab(page, "Overview")).toHaveAttribute("aria-current", "page");

    // With a reading, every section shows, in order.
    await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText([
      "A moment to check in",
      "Your measurements",
      "Check-ins",
      "Recent recordings",
    ]);

    const recent = page.getByRole("region", { name: "Recent recordings" });
    const newest = recent.getByRole("listitem").first();
    await expect(newest).toContainText(/Weight.*72\.4 kg/);
    await expectNoAxeViolations(page);

    await newest.getByRole("link").click();
    await expect(page.getByRole("heading", { level: 2, name: "History" })).toBeVisible();
    await expect(biometricsTab(page, "History")).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("article").filter({ hasText: note })).toContainText(
      /Weight.*72\.4 kg/,
    );
  });
});
