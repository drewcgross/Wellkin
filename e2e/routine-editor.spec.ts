import { randomUUID } from "node:crypto";
import { expectNoAxeViolations } from "./axe.ts";
import { PersonaKey } from "@wellkin/dev-seed";
import { expect, test } from "./fixtures.ts";
import { invokerAs } from "./invoke.ts";
import { restoreAccountAfterEach } from "./restore.ts";

// A user writes a strength routine of their own, saves it, opens it again and edits it. Routines
// can't be deleted, so its name is the journey's own.
test("create a strength routine with warm-up sets and recovery, then edit it", async ({ page }) => {
  const name = `Squat day ${randomUUID().slice(0, 8)}`;
  await page.goto("/training/routines");
  await page.getByRole("link", { name: "New routine" }).click();
  await page.getByRole("textbox", { name: "Routine name" }).fill(name);

  // Beside an empty routine the library is open already.
  const library = page.getByRole("complementary", { name: "Exercise library" });
  await library.getByRole("searchbox", { name: "Search exercises" }).fill("back squat");
  await library.getByRole("button", { name: "Add Barbell back squat" }).click();

  const squat = page.getByRole("region", { name: "1 Barbell back squat" });
  await squat.getByRole("textbox", { name: "Sets", exact: true }).fill("3");
  await squat.getByRole("textbox", { name: "Reps" }).fill("5");
  await squat.getByRole("textbox", { name: "Load (kg)" }).fill("80");
  await squat.getByRole("textbox", { name: "Recovery between sets" }).fill("2-3 min");
  await squat.getByRole("button", { name: "Customize individual sets" }).click();
  await squat.getByRole("button", { name: "Add warm-up set" }).click();
  await squat.getByRole("textbox", { name: "Reps, Warm-up 1" }).fill("5");
  await squat.getByRole("textbox", { name: "Load (kg), Warm-up 1" }).fill("40");
  await squat.getByRole("textbox", { name: "Recovery after warm-up 1" }).fill("1:00");
  await expectNoAxeViolations(page);

  // By keyboard: in development the persona button lies over the save bar's corner.
  await page.getByRole("button", { name: "Save", exact: true }).press("Enter");
  await expect(page.getByText("Routine saved")).toBeVisible();
  await expect(page.getByText("Ready to use")).toBeVisible();
  await expect(page).toHaveURL(/\/training\/routines\/[0-9a-f-]{36}\/edit$/);

  // On its own page, as it was written.
  await page.getByRole("link", { name, exact: true }).click();
  await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
  await page.getByRole("button", { name: "View sets" }).click();
  const table = page.getByRole("table");
  await expect(table.getByRole("row", { name: /^Warm-up 1/ })).toContainText("40");
  await expect(table.getByRole("row", { name: /^Set 1/ })).toContainText(/2\W*–\W*3\smin/);

  await page.getByRole("link", { name: "Edit", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Routine name" })).toHaveValue(name);
  await squat.getByRole("button", { name: "Edit sets" }).click();
  await squat.getByRole("textbox", { name: "Load (kg), Set 3" }).fill("85");
  await squat.getByRole("button", { name: "Actions for set 1" }).click();
  await page.getByRole("menuitem", { name: "Remove set" }).click();
  // The menu closes first, then the set goes.
  await expect(squat.getByRole("textbox", { name: "Load (kg), Set 3" })).toHaveCount(0);
  await page.getByRole("button", { name: "Save", exact: true }).press("Enter");
  await expect(page.getByText("Routine saved")).toBeVisible();

  await page.reload();
  await expect(squat.getByText("1 warm-up set · 2 working sets")).toBeVisible();
  await squat.getByRole("button", { name: "Edit sets" }).click();
  await expect(squat.getByRole("textbox", { name: "Load (kg), Warm-up 1" })).toHaveValue("40");
  await expect(squat.getByRole("textbox", { name: "Load (kg), Set 1" })).toHaveValue("80");
  await expect(squat.getByRole("textbox", { name: "Load (kg), Set 2" })).toHaveValue("85");
});

// Cardio goes by a distance or a time, or states neither: a run for a time at a range of paces,
// and a hike with nothing to aim at, are both ready and read back as they were written.
test("a run by time with a range of paces, and a hike with no targets", async ({ page }) => {
  const name = `Long weekend ${randomUUID().slice(0, 8)}`;
  await page.goto("/training/routines");
  await page.getByRole("link", { name: "New routine" }).click();
  await page.getByRole("textbox", { name: "Routine name" }).fill(name);
  await page.getByRole("button", { name: "Warm-up", exact: true }).click();
  const warmUp = page.getByRole("textbox", { name: "Warm-up" });
  await expect(warmUp).toBeFocused();
  await warmUp.fill("5-10");

  const library = page.getByRole("complementary", { name: "Exercise library" });
  const search = library.getByRole("searchbox", { name: "Search exercises" });
  await search.fill("running");
  await library.getByRole("button", { name: "Add Running", exact: true }).click();
  await search.fill("hiking");
  await library.getByRole("button", { name: "Add Hiking", exact: true }).click();

  const run = page.getByRole("region", { name: "1 Running" });
  await run.getByRole("button", { name: "Duration", exact: true }).click();
  await run.getByRole("textbox", { name: "Duration" }).fill("60");
  await run.getByRole("textbox", { name: "Pace (min/km)" }).fill("5-6");
  await run.getByRole("textbox", { name: "Pace (min/km)" }).press("Enter");
  await expect(run.getByText(/^Estimated distance: 10\.0\W*–\W*12\.0\skm$/)).toBeVisible();
  await expectNoAxeViolations(page);

  await page.getByRole("button", { name: "Save", exact: true }).press("Enter");
  await expect(page.getByText("Routine saved")).toBeVisible();
  await expect(page.getByText("Ready to use")).toBeVisible();

  await page.reload();
  await expect(warmUp).toHaveValue(/^5\W*–\W*10\smin$/);
  await expect(run.getByRole("textbox", { name: "Duration" })).toHaveValue(/^60\smin$/);
  await expect(run.getByRole("textbox", { name: "Pace (min/km)" })).toHaveValue(
    /^5:00\W*–\W*6:00$/,
  );
  const hike = page.getByRole("region", { name: "2 Hiking" });
  await expect(hike.getByRole("textbox", { name: "Pace (min/km)" })).toHaveValue("");
});

// A pace typed for an exercise just added is per that exercise's own distance, before it is first
// saved as after: 1:50 for a rower is per 500 m in either unit system.
test.describe("the pace of an exercise just added", () => {
  restoreAccountAfterEach(PersonaKey.New);

  for (const { unitSystem, swum } of [
    { unitSystem: "metric", swum: "100 m" },
    { unitSystem: "imperial", swum: "100 yd" },
  ] as const) {
    test(`is what was typed once saved, ${unitSystem}`, async ({ page, stack }) => {
      const invoke = invokerAs(PersonaKey.New, stack.apiUrl);
      const { version, ...preferences } = await invoke("core.prefs.get", {});
      await invoke("core.prefs.update", { ...preferences, unitSystem, expectedVersion: version });
      await page.goto("/training/routines");
      await page.getByRole("link", { name: "New routine" }).click();
      await page
        .getByRole("textbox", { name: "Routine name" })
        .fill(`Paces ${randomUUID().slice(0, 8)}`);
      const library = page.getByRole("complementary", { name: "Exercise library" });
      const paces = [
        { name: "Indoor rowing", per: "500 m" },
        { name: "Freestyle swimming", per: swum },
      ].map(({ name, per }, at) => ({
        name,
        field: page
          .getByRole("region", { name: `${at + 1} ${name}` })
          .getByRole("textbox", { name: `Pace (min/${per})` }),
      }));
      for (const { name, field } of paces) {
        await library.getByRole("searchbox", { name: "Search exercises" }).fill(name);
        await library.getByRole("button", { name: `Add ${name}`, exact: true }).click();
        await field.fill("1:50");
      }
      await page.getByRole("button", { name: "Save", exact: true }).press("Enter");
      await expect(page.getByText("Routine saved")).toBeVisible();
      for (const { field } of paces) await expect(field).toHaveValue("1:50");
      await page.reload();
      for (const { field } of paces) await expect(field).toHaveValue("1:50");
    });
  }
});

// On a phone the library covers the editor, and its filters and previews cover it in turn. Esc,
// as the browser sends it, puts away only what is on top, and nothing counts as a change.
test("find an exercise on a phone without touching the routine", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/training/routines/new");
  await expect(page.getByRole("textbox", { name: "Routine name" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();
  await page.getByRole("button", { name: "Open the exercise library" }).click();

  const library = page.getByRole("dialog", { name: "Exercise library" });
  const search = library.getByRole("searchbox", { name: "Search exercises" });
  await search.fill("nothing like it");
  await search.press("Escape");
  await expect(search).toHaveValue("");
  await expect(library).toBeVisible();

  await library.getByRole("button", { name: "Filters" }).click();
  const filters = page.getByRole("dialog", { name: "Filters" });
  await filters.getByRole("button", { name: "Equipment" }).click();
  await filters.getByRole("checkbox", { name: "Barbell", exact: true }).click();
  await expect(filters.getByRole("status")).toContainText("1 filter on");
  await expectNoAxeViolations(page);
  await page.keyboard.press("Escape");
  await expect(filters).toBeHidden();

  await search.fill("back squat");
  const row = library.getByRole("button", { name: "Barbell back squat", exact: true });
  await row.click();
  const preview = page.getByRole("dialog", { name: "Barbell back squat" });
  await expect(preview.getByRole("button", { name: "Add to end of routine" })).toBeInViewport();
  // Its content scrolls by keyboard.
  await page.keyboard.press("Tab");
  const about = preview.getByRole("group", { name: "About Barbell back squat" });
  await expect(about).toBeFocused();
  await expect(preview.getByText("Equipment", { exact: true })).toBeAttached();
  const top = (await about.boundingBox())?.y ?? 0;
  await page.keyboard.press("End");
  await expect.poll(async () => (await about.boundingBox())?.y ?? 0).toBeLessThan(top);
  await expectNoAxeViolations(page);
  await page.keyboard.press("Escape");
  await expect(preview).toBeHidden();
  await expect(row).toBeFocused();

  await library.getByRole("button", { name: "Done" }).click();
  await expect(library).toBeHidden();
  await expect(page.getByText("Unsaved changes")).toBeHidden();
  await expect(page.getByRole("button", { name: "Save", exact: true })).toBeDisabled();
});

// Back from a sheet, as a phone's own Back is: the question shows over whatever is open, and
// answering it by touch either gives that back or leaves.
test.describe("by touch", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("Back with changes asks over the library, its filters and a preview", async ({ page }) => {
    await page.goto("/training/routines");
    await page.getByRole("link", { name: "New routine" }).tap();
    const name = page.getByRole("textbox", { name: "Routine name" });
    await name.fill("Never saved");
    await page.getByRole("button", { name: "Open the exercise library" }).tap();
    const library = page.getByRole("dialog", { name: "Exercise library" });
    const question = page.getByRole("alertdialog", { name: "Discard unsaved changes?" });
    const keepEditing = async () => {
      await page.evaluate(() => history.back());
      await question.getByRole("button", { name: "Keep editing" }).tap();
      await expect(question).toBeHidden();
    };

    const filtersButton = library.getByRole("button", { name: "Filters" });
    await filtersButton.focus();
    await keepEditing();
    await expect(filtersButton).toBeFocused();

    await filtersButton.tap();
    const filters = page.getByRole("dialog", { name: "Filters" });
    await expect(filters).toBeVisible();
    await keepEditing();
    await filters.getByRole("button", { name: "Show results" }).tap();
    await expect(filters).toBeHidden();

    await library.getByRole("searchbox").fill("back squat");
    await library.getByRole("button", { name: "Barbell back squat", exact: true }).tap();
    const preview = page.getByRole("dialog", { name: "Barbell back squat" });
    await expect(preview).toBeVisible();
    await keepEditing();
    await preview.getByRole("button", { name: "Close" }).tap();
    await expect(preview).toBeHidden();

    await library.getByRole("button", { name: "Done" }).tap();
    await expect(name).toHaveValue("Never saved");
    await page.getByRole("button", { name: "Exercise", exact: true }).tap();
    await page.evaluate(() => history.back());
    await question.getByRole("button", { name: "Discard changes" }).tap();
    await expect(page).toHaveURL(/\/training\/routines$/);
    await expect(library).toBeHidden();
  });
});

// Leaving a field shows or clears what is wrong with it, there and above the steps, which moves
// what is below: the click or tap that left the field still lands. The routine is named, so that
// the value is all there is to finish.
for (const width of [390, 820, 1440]) {
  for (const hasTouch of [false, true]) {
    test.describe(`${width} wide, by ${hasTouch ? "touch" : "mouse"}`, () => {
      test.use({ viewport: { width, height: 1300 }, hasTouch, isMobile: hasTouch });

      test("a click that leaves a field isn't missed", async ({ page }) => {
        await page.goto("/training/routines/new");
        await page.getByRole("textbox", { name: "Routine name" }).fill("Never saved");
        const isBeside = width >= 1280;
        const library = isBeside
          ? page.getByRole("complementary", { name: "Exercise library" })
          : page.getByRole("dialog", { name: "Exercise library" });
        const close = library.getByRole("button", {
          name: isBeside ? "Close the exercise library" : "Done",
        });
        const add = page.getByRole("button", { name: "Exercise", exact: true });
        if (!isBeside) await add.click();
        await library.getByRole("searchbox").fill("back squat");
        await library.getByRole("button", { name: "Add Barbell back squat" }).click();
        await close.click();

        const reps = page.getByRole("textbox", { name: "Reps" });
        for (const [typed, invalid] of [
          ["abc", "true"],
          ["8", null],
        ] as const) {
          await reps.fill(typed);
          const before = await add.boundingBox();
          if (before === null) throw new Error("No Exercise button");
          const [x, y] = [before.x + before.width / 2, before.y + before.height / 2];
          if (hasTouch) await page.touchscreen.tap(x, y);
          else {
            await page.mouse.move(x, y);
            await page.mouse.down();
            await expect(reps).not.toBeFocused();
            expect(await add.boundingBox()).toEqual(before);
            await page.mouse.up();
          }
          await expect(library).toBeVisible();
          await expect(reps).toHaveValue(typed);
          if (invalid === null) await expect(reps).not.toHaveAttribute("aria-invalid");
          else await expect(reps).toHaveAttribute("aria-invalid", invalid);
          expect((await add.boundingBox())?.y).not.toBe(before.y);
          await close.click();
        }
      });
    });
  }
}
