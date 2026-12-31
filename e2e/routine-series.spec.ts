import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { PersonaKey } from "@wellkin/dev-seed";
import { expectNoAxeViolations } from "./axe.ts";
import { expect, test } from "./fixtures.ts";
import { invokerAs } from "./invoke.ts";
import { restoreAccountAfterEach } from "./restore.ts";

const libraryOf = (page: Page) => page.getByRole("complementary", { name: "Exercise library" });

/** A new routine whose first step is a series, which the library adds to. */
async function startSeries(page: Page, name: string) {
  await page.goto("/training/routines");
  await page.getByRole("link", { name: "New routine" }).click();
  await page.getByRole("textbox", { name: "Routine name" }).fill(name);
  await page.getByRole("button", { name: "Series", exact: true }).click();
  await expect(libraryOf(page).getByText("#1 - Series")).toBeVisible();
}

async function addExercise(page: Page, name: string) {
  await libraryOf(page).getByRole("searchbox", { name: "Search exercises" }).fill(name);
  await libraryOf(page)
    .getByRole("button", { name: `Add ${name}`, exact: true })
    .click();
}

async function save(page: Page) {
  // By keyboard: in development the persona button lies over the save bar's corner.
  await page.getByRole("button", { name: "Save", exact: true }).press("Enter");
  await expect(page.getByText("Routine saved")).toBeVisible();
  await expect(page.getByText("Ready to use")).toBeVisible();
}

test("a superset with more load in the last round", async ({ page }) => {
  const name = `Heavier each round ${randomUUID().slice(0, 8)}`;
  await startSeries(page, name);
  await addExercise(page, "Barbell bench press");
  await addExercise(page, "Barbell bent-over row");

  const superset = page.getByRole("region", { name: "1 Superset" });
  await superset.getByRole("button", { name: "Add recovery between rounds" }).click();
  await superset.getByRole("textbox", { name: "Recovery between rounds" }).fill("1:30");
  const bench = superset.getByRole("group", { name: "1a Barbell bench press" });
  const row = superset.getByRole("group", { name: "1b Barbell bent-over row" });
  for (const [member, load] of [
    [bench, "60"],
    [row, "50"],
  ] as const) {
    await member.getByRole("textbox", { name: "Reps" }).fill("8");
    await member.getByRole("textbox", { name: "Load (kg)" }).fill(load);
  }
  await bench.getByRole("button", { name: "Actions for Barbell bench press" }).click();
  await page.getByRole("menuitem", { name: "Edit rounds" }).click();
  await bench.getByRole("textbox", { name: "Load (kg), Round 3" }).fill("65");
  await expectNoAxeViolations(page);
  await save(page);

  await page.reload();
  await expect(bench.getByText(/^Rounds 1\W2\W+8\sreps\W+60\skg$/)).toBeVisible();
  await expect(bench.getByText(/^Round 3\W+8\sreps\W+65\skg$/)).toBeVisible();
  await expect(row.getByRole("textbox", { name: "Load (kg)" })).toHaveValue("50");
  await expect(superset.getByRole("textbox", { name: "Recovery between rounds" })).toHaveValue(
    "1:30",
  );
});

// A distance in a series is a track's, in metres in either unit system; its pace isn't.
test.describe("running intervals", () => {
  restoreAccountAfterEach(PersonaKey.New);

  for (const { unitSystem, per, pace, estimate } of [
    { unitSystem: "metric", per: "km", pace: "5:00", estimate: /^Estimated duration: 2\smin$/ },
    { unitSystem: "imperial", per: "mi", pace: "8:00", estimate: /^Estimated duration: 1:59$/ },
  ] as const) {
    test(`read back as they were written, ${unitSystem}`, async ({ page, stack }) => {
      const invoke = invokerAs(PersonaKey.New, stack.apiUrl);
      const { version, ...preferences } = await invoke("core.prefs.get", {});
      await invoke("core.prefs.update", { ...preferences, unitSystem, expectedVersion: version });
      await startSeries(page, `Track day ${randomUUID().slice(0, 8)}`);
      await addExercise(page, "Running");
      await addExercise(page, "Walking");

      const intervals = page.getByRole("region", { name: "1 Intervals" });
      await intervals.getByRole("textbox", { name: "Rounds" }).fill("6");
      const run = intervals.getByRole("group", { name: "1a Running" });
      const walk = intervals.getByRole("group", { name: "1b Walking" });
      const distance = run.getByRole("textbox", { name: "Distance (m)" });
      const paceField = run.getByRole("textbox", { name: `Pace (min/${per})` });
      await distance.fill("400");
      await paceField.fill(pace);
      await walk.getByRole("button", { name: "Duration", exact: true }).click();
      await walk.getByRole("textbox", { name: "Duration" }).fill("1:30");
      await save(page);

      await page.reload();
      await expect(intervals.getByRole("textbox", { name: "Rounds" })).toHaveValue("6");
      await expect(distance).toHaveValue("400");
      await expect(paceField).toHaveValue(pace);
      await expect(run.getByText(estimate)).toBeVisible();
      await expect(walk.getByRole("textbox", { name: "Duration" })).toHaveValue("1:30");
    });
  }
});
