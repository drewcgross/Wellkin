import { PersonaKey } from "@wellkin/dev-seed";
import { expect, type Locator, type Page, test } from "./fixtures.ts";
import { expectNoAxeViolations } from "./axe.ts";
import { rail } from "./frame.ts";
import { invokerAs } from "./invoke.ts";

async function openLibraryAsLena(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: /^DEV · / }).click();
  await page
    .getByRole("tabpanel", { name: "Users" })
    .getByRole("button", { name: /Lena Long/ })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Lena" })).toBeVisible();
  await rail(page).getByRole("link", { name: "Training" }).click();
  await expect(page).toHaveURL(/\/training\/exercises$/);
  return page.getByRole("navigation", { name: "Exercises" });
}

/**
 * The list's count as shown now, so a journey can expect it again later without depending on how
 * many exercises the baseline catalogue ships.
 */
const countShown = async (library: Locator) =>
  (await library.getByRole("status").textContent()) ?? "";

test.describe("exercise library", () => {
  test("search by another name, open an exercise and come back to the search", async ({ page }) => {
    const library = await openLibraryAsLena(page);
    // Lena's own exercise is listed beside the library's, marked as hers.
    await expect(library.getByRole("link", { name: /^Deficit push-up/ })).toContainText("Yours");

    const search = library.getByRole("searchbox", { name: "Search exercises" });
    await search.fill("press-up");
    // Found by its other name; her own push-up, which has none, is not.
    await expect(library.getByRole("link", { name: /^Push-up/ })).toBeVisible();
    await expect(library.getByRole("link", { name: /^Deficit push-up/ })).toHaveCount(0);
    const found = await library.getByRole("listitem").count();
    await library.getByRole("link", { name: /^Push-up/ }).click();

    const detail = page.getByRole("region", { name: "Push-up", exact: true });
    await expect(detail.getByRole("heading", { level: 2, name: "Push-up" })).toBeVisible();
    await expect(detail.getByText("Also called Press-up")).toBeVisible();
    await expect(
      detail.getByRole("region", { name: "How to do it" }).getByRole("listitem"),
    ).toHaveCount(4);
    await expectNoAxeViolations(page);

    // Away to another module, then the browser's Back: the search is as it was.
    await rail(page).getByRole("link", { name: "Goals" }).click();
    await expect(page).toHaveURL(/\/goals$/);
    await page.goBack();
    await expect(detail).toBeVisible();
    await expect(search).toHaveValue("press-up");
    await expect(library.getByRole("listitem")).toHaveCount(found);
  });

  test("filter by muscle group and equipment, and keep the filters through a reload and back", async ({
    page,
  }) => {
    const library = await openLibraryAsLena(page);
    const everything = await countShown(library);
    await library.getByRole("button", { name: "Filters" }).click();
    await library
      .getByRole("group", { name: "Muscle group" })
      .getByRole("checkbox", { name: "Glutes" })
      .click();
    // Worked primarily or secondarily: squats are in, push-ups (no glutes) are out.
    await expect(library.getByRole("link", { name: /^Barbell back squat/ })).toBeVisible();
    await expect(library.getByRole("link", { name: /^Push-up/ })).toHaveCount(0);
    await library
      .getByRole("group", { name: "Uses" })
      .getByRole("checkbox", { name: "Kettlebells" })
      .click();
    // Both filters, by and: the barbell squat works the glutes but uses no kettlebell.
    await expect(library.getByRole("link", { name: /^Goblet squat/ })).toBeVisible();
    await expect(library.getByRole("link", { name: /^Barbell back squat/ })).toHaveCount(0);
    const filtered = await countShown(library);
    await expect(page).toHaveURL(/muscle=glutes.*uses=/);
    await library.getByRole("link", { name: /^Goblet squat/ }).click();
    await expect(page.getByRole("region", { name: "Goblet squat", exact: true })).toBeVisible();
    await expectNoAxeViolations(page);

    await page.reload();
    await expect(library.getByRole("checkbox", { name: "Glutes" })).toBeChecked();
    await expect(library.getByRole("checkbox", { name: "Kettlebells" })).toBeChecked();
    await expect(library.getByRole("status")).toHaveText(filtered);

    await rail(page).getByRole("link", { name: "Goals" }).click();
    await expect(page).toHaveURL(/\/goals$/);
    await page.goBack();
    await expect(library.getByRole("status")).toHaveText(filtered);
    const filters = library.getByRole("button", { name: "Filters", exact: true });
    await expect(filters).toHaveText(/^Filters\s*\(2\)$/);
    await expect(filters).toHaveAccessibleDescription("2 filters on");

    await library.getByRole("button", { name: "Clear filters" }).click();
    await expect(library.getByRole("status")).toHaveText(everything);
  });

  test("on a phone, collapse an activity, search into it, and find it collapsed again", async ({
    page,
  }) => {
    const library = await openLibraryAsLena(page);
    await page.setViewportSize({ width: 390, height: 844 });
    const strength = library.getByRole("button", { name: "Strength", exact: true });
    await strength.click();
    await expect(strength).toHaveAttribute("aria-expanded", "false");
    await expect(library.getByRole("link", { name: /^Push-up/ })).toHaveCount(0);

    // A search opens the activities with a match; the list and the exercise take turns.
    const search = library.getByRole("searchbox", { name: "Search exercises" });
    await search.fill("press-up");
    await expect(strength).toHaveAttribute("aria-expanded", "true");
    await library.getByRole("link", { name: /^Push-up/ }).click();
    await expect(page.getByRole("region", { name: "Push-up", exact: true })).toBeVisible();
    await page.getByRole("link", { name: "All exercises" }).click();
    await expect(search).toHaveValue("press-up");
    await expect(strength).toHaveAttribute("aria-expanded", "true");
    await expectNoAxeViolations(page);

    // Clearing the search returns the activities as they were before it.
    await library.getByRole("button", { name: "Clear search" }).click();
    await expect(strength).toHaveAttribute("aria-expanded", "false");
  });

  test.describe("equipment", () => {
    // Lena's equipment is put back to not set up, as the seed leaves it.
    test.afterEach(async ({ stack }) => {
      const invoke = invokerAs(PersonaKey.LongHistory, stack.apiUrl);
      const { version } = await invoke("modules.training.getAvailableEquipment", {});
      await invoke("modules.training.setAvailableEquipment", {
        available: { kind: "notSetUp" },
        expectedVersion: version,
      });
    });

    test("list your equipment, then find the exercises that fit it", async ({ page }) => {
      const library = await openLibraryAsLena(page);
      // Equipment lives behind Filters: until it is listed, they lead with the way to list it.
      await library.getByRole("button", { name: "Filters" }).click();
      await expect(library.getByRole("checkbox", { name: "Fits my equipment" })).toHaveCount(0);
      await library.getByRole("link", { name: "List your equipment" }).click();
      await expect(page).toHaveURL(/\/training\/equipment$/);

      const form = page.getByRole("form", { name: "Your equipment" });
      await form.getByRole("button", { name: "Choose equipment" }).click();
      await form.getByRole("checkbox", { name: "Pull-up bar" }).check();
      await form.getByRole("button", { name: "Save" }).click();
      await expect(form.getByText("Equipment saved")).toBeVisible();
      await expectNoAxeViolations(page);

      await page.getByRole("link", { name: "Exercises", exact: true }).first().click();
      const filters = library.getByRole("button", { name: "Filters", exact: true });
      await filters.click();
      await library.getByRole("checkbox", { name: "Fits my equipment" }).click();
      await expect(filters).toHaveText(/^Filters\s*\(1\)$/);
      // What needs a pull-up bar or nothing fits; her own push-up doesn't say what it needs.
      await expect(library.getByRole("status")).toContainText(
        " · 1 hidden because its equipment isn't specified",
      );
      await expect(page).toHaveURL(/fits=equipment/);
      await expect(library.getByRole("link", { name: /^Pull-up/ })).toBeVisible();
      await expect(library.getByRole("link", { name: /^Push-up/ })).toBeVisible();
      await expect(library.getByRole("link", { name: /^Band-assisted pull-up/ })).toHaveCount(0);
      await expect(library.getByRole("link", { name: /^Barbell back squat/ })).toHaveCount(0);

      // Combined with a filter, by and.
      await library
        .getByRole("group", { name: "Uses" })
        .getByRole("checkbox", { name: "Pull-up bar" })
        .click();
      await expect(library.getByRole("link", { name: /^Push-up/ })).toHaveCount(0);
      await library.getByRole("link", { name: /^Pull-up/ }).click();
      const detail = page.getByRole("region", { name: "Pull-up", exact: true });
      await expect(detail.getByText("Fits your equipment").first()).toBeVisible();
      await expectNoAxeViolations(page);
    });
  });

  test.describe("favourites", () => {
    // The journey unmarks what it marks; should it fail first, Lena's favourites are put back.
    test.afterEach(async ({ stack }) => {
      const invoke = invokerAs(PersonaKey.LongHistory, stack.apiUrl);
      const { exercises } = await invoke("modules.training.listFavourites", {});
      for (const exercise of exercises) {
        await invoke("modules.training.setFavourite", { exercise, favourite: false });
      }
    });

    test("star an exercise, show only favourites, and unmark it on its page", async ({ page }) => {
      const library = await openLibraryAsLena(page);
      const star = library.getByRole("button", { name: "Favourite Plank" });
      await star.click();
      await expect(star).toHaveAttribute("aria-pressed", "true");
      // Shown as pressed at once; until it is kept, another press does nothing.
      await expect(star).toHaveAttribute("aria-disabled", "false");
      // The star marks it without opening it.
      await expect(page).toHaveURL(/\/training\/exercises$/);

      await library
        .getByRole("group", { name: "Show" })
        .getByRole("button", { name: "Favourites" })
        .click();
      await expect(page).toHaveURL(/\?show=favourites$/);
      await expect(library.getByRole("listitem")).toHaveCount(1);
      await library.getByRole("link", { name: /^Plank/ }).click();

      const detail = page.getByRole("region", { name: "Plank", exact: true });
      // The page's star, beside the name, follows the list's.
      const favourite = detail.getByRole("button", { name: "Favourite Plank", exact: true });
      await expect(favourite).toHaveAttribute("aria-pressed", "true");
      await expectNoAxeViolations(page);

      // A reload keeps Favourites, and what Wellkin kept.
      await page.reload();
      await expect(favourite).toHaveAttribute("aria-pressed", "true");
      await favourite.click();
      await expect(favourite).toHaveAttribute("aria-pressed", "false");
      await expect(library.getByText("No favourites yet.", { exact: false })).toBeVisible();
    });
  });

  test.describe("personal tags", () => {
    // The journey takes off what it puts on; should it fail first, Lena's tags come off. The tag
    // itself stays hers, but a tag on no exercise is never offered as a filter.
    test.afterEach(async ({ stack }) => {
      const invoke = invokerAs(PersonaKey.LongHistory, stack.apiUrl);
      const { tags } = await invoke("modules.training.listPersonalTags", {});
      for (const { id: tag, exercises } of tags) {
        for (const exercise of exercises) {
          await invoke("modules.training.removePersonalTag", { exercise, tag });
        }
      }
    });

    test("tag a system exercise by typing a new tag, then filter by it", async ({ page }) => {
      const library = await openLibraryAsLena(page);
      await library.getByRole("link", { name: /^Push-up/ }).click();
      const detail = page.getByRole("region", { name: "Push-up", exact: true });
      // The field is out of sight until asked for.
      await detail.getByRole("button", { name: "Add a tag" }).click();
      await expectNoAxeViolations(page);
      await detail.getByRole("combobox", { name: "Add a tag" }).fill("Before work");
      await detail.getByRole("button", { name: "Add", exact: true }).click();
      await expect(
        detail.getByRole("button", { name: "Remove Before work from your tags" }),
      ).toBeVisible();
      // Still a Wellkin exercise: the tag is only Lena's.
      await expect(detail.getByText("Wellkin exercise")).toBeVisible();
      await expectNoAxeViolations(page);

      await library.getByRole("button", { name: "Filters" }).click();
      await library
        .getByRole("group", { name: "Your tags" })
        .getByRole("checkbox", { name: "Before work" })
        .click();
      await expect(library.getByRole("status")).toHaveText("1 exercise");
      await expect(library.getByRole("link", { name: /^Push-up/ })).toBeVisible();
      // The address holds the tag's id, never its name.
      await expect(page).toHaveURL(/\?tag=[0-9a-f-]{36}$/);

      await page.reload();
      await expect(library.getByRole("status")).toHaveText("1 exercise");
    });
  });
});
