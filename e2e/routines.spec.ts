import { PersonaKey } from "@wellkin/dev-seed";
import { expect, type Locator, type Page, test } from "./fixtures.ts";
import { expectNoAxeViolations } from "./axe.ts";
import { rail } from "./frame.ts";
import { invokerAs } from "./invoke.ts";

async function openRoutinesAsLena(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: /^DEV · / }).click();
  await page
    .getByRole("tabpanel", { name: "Users" })
    .getByRole("button", { name: /Lena Long/ })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Hello, Lena" })).toBeVisible();
  await rail(page).getByRole("link", { name: "Training" }).click();
  await page.getByRole("link", { name: "Routines" }).click();
  await expect(page).toHaveURL(/\/training\/routines$/);
  return page.getByRole("region", { name: "Routines" });
}

/** The routines listed, without the link to a new one. */
const routineLinks = (list: Locator) =>
  list.getByRole("link").filter({ hasNotText: "New routine" });

test("search routines, open one, go to the next and come back to the search", async ({ page }) => {
  const list = await openRoutinesAsLena(page);
  // Her own beside Wellkin's, and the one she hasn't finished.
  await expect(list.getByRole("link", { name: "Bodyweight circuit" })).toBeVisible();
  await expect(list.getByRole("link", { name: "Tuesday routine" })).toBeVisible();
  await expectNoAxeViolations(page);

  const search = list.getByRole("searchbox", { name: "Search routines" });
  await search.fill("body");
  await expect(routineLinks(list)).toHaveText([
    "Bodyweight circuit",
    "Full body one",
    "Full body three",
    "Full body two",
    "Upper body basics",
    "Upper body superset",
    "Lower body basics",
    "Lower body strength",
    "Full-body core",
  ]);

  await list.getByRole("link", { name: "Upper body superset" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Upper body superset" })).toBeVisible();
  await expect(page.getByText("6 of 9")).toBeVisible();
  await expect(page.getByText(/^About 20\smin$/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Muscles and equipment" })).toBeVisible();
  await page.getByRole("button", { name: "Sets by muscle" }).click();
  await expect(page.getByRole("button", { name: "Hide sets by muscle" })).toBeVisible();
  await expectNoAxeViolations(page);

  await page.getByRole("button", { name: "Next routine" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Lower body basics" })).toBeVisible();
  await expect(page.getByText("7 of 9")).toBeVisible();

  // The browser's Back retraces a routine at a time; the page's own goes to the results.
  await page.goBack();
  await expect(page.getByText("6 of 9")).toBeVisible();
  await page.getByRole("link", { name: "Back to results" }).click();
  await expect(search).toHaveValue("body");
  await expect(routineLinks(list)).toHaveCount(9);
});

test("filter routines, open one and come back to the filters", async ({ page }) => {
  const list = await openRoutinesAsLena(page);
  const filters = page.getByRole("region", { name: "Filters" });
  await filters.getByRole("checkbox", { name: "Beginner" }).click();
  await filters.getByRole("checkbox", { name: "Up to 30 min" }).click();
  await expect(page).toHaveURL(/[?&]time=short&level=beginner$/);
  await expect(routineLinks(list)).toHaveText(["Bodyweight circuit", "Hip and shoulder mobility"]);
  await expectNoAxeViolations(page);

  await list.getByRole("link", { name: "Bodyweight circuit" }).click();
  await expect(page.getByText("1 of 2")).toBeVisible();
  await page.getByRole("link", { name: "Back to results" }).click();
  await expect(filters.getByRole("checkbox", { name: "Beginner" })).toBeChecked();
  await expect(routineLinks(list)).toHaveCount(2);

  // The address holds the filters, so a reload keeps them.
  await page.reload();
  await expect(list.getByRole("button", { name: "Remove Level: Beginner" })).toBeVisible();
  await list.getByRole("button", { name: "Clear filters" }).click();
  await expect(list.getByRole("link", { name: "Tuesday routine" })).toBeVisible();
  await expect(page).toHaveURL(/\/training\/routines$/);
});

test("find routines by muscle, by name and from a routine", async ({ page }) => {
  const list = await openRoutinesAsLena(page);
  const muscles = page.getByRole("region", { name: "Muscles" });
  // By name, from the keyboard: the figure takes a pointer only.
  await muscles.getByRole("button", { name: "Choose by name" }).press("Enter");
  await muscles.getByRole("button", { name: "Lower back" }).press("Enter");
  await expect(page).toHaveURL(/[?&]work=lower-back$/);
  await expect(list.getByRole("region", { name: "Secondarily works lower back" })).toBeVisible();
  await expectNoAxeViolations(page);

  await list.getByRole("link", { name: "Upper body superset" }).click();
  await page.getByRole("link", { name: "Back to results" }).click();
  await page.reload();
  await expect(list.getByRole("button", { name: "Remove Work: lower back" })).toBeVisible();

  // From a routine: nothing chosen until the user says what to do with its muscles.
  await list.getByRole("link", { name: "Upper body superset" }).click();
  await page.getByRole("link", { name: "Find routines by muscle" }).click();
  await expect(list.getByRole("link", { name: "Tuesday routine" })).toBeVisible();
  await expectNoAxeViolations(page);
  await muscles.getByRole("button", { name: "Avoid these" }).click();
  await expect(list.getByRole("link", { name: "Upper body superset" })).toHaveCount(0);
  await expect(list.getByRole("link", { name: "Hip and shoulder mobility" })).toBeVisible();
});

test("open a group of routines, go through it and find it from a routine", async ({ page }) => {
  const list = await openRoutinesAsLena(page);
  await list.getByRole("link", { name: "Three-day full body" }).click();
  const group = page.getByRole("article", { name: "Three-day full body" });
  await expect(group.getByRole("listitem").getByRole("link")).toHaveText([
    "Full body one",
    "Full body two",
    "Full body three",
  ]);
  await expectNoAxeViolations(page);

  await group.getByRole("link", { name: "Full body one" }).click();
  await page.getByRole("button", { name: "Next routine" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Full body two" })).toBeVisible();
  await expect(page.getByText("2 of 3")).toBeVisible();
  // The address holds the group, so a reload stays in it.
  await page.reload();
  const inGroup = page.getByRole("navigation", { name: "In this group" });
  await expect(inGroup.getByRole("link", { name: "Full body two" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expectNoAxeViolations(page);
  await page.getByRole("link", { name: "Three-day full body" }).click();
  await group.getByRole("link", { name: "All routines" }).click();

  // Found by itself, it says which group it is part of.
  await list.getByRole("searchbox", { name: "Search routines" }).fill("full body two");
  await list.getByRole("link", { name: "Full body two" }).click();
  await page.getByRole("link", { name: "Three-day full body" }).click();
  await expect(group).toBeVisible();
});

test.describe("favourites and personal tags", () => {
  // The journey leaves a tag on a routine, and a favourite if it fails first: both come off. The
  // tag itself stays Lena's, but one on no routine is never offered as a filter.
  test.afterEach(async ({ stack }) => {
    const invoke = invokerAs(PersonaKey.LongHistory, stack.apiUrl);
    const { routines } = await invoke("modules.training.listFavourites", {});
    for (const routine of routines) {
      await invoke("modules.training.setRoutineFavourite", { routine, favourite: false });
    }
    const { tags } = await invoke("modules.training.listPersonalTags", {});
    for (const { id: tag, routines: tagged } of tags) {
      for (const routine of tagged) {
        await invoke("modules.training.removeRoutinePersonalTag", { routine, tag });
      }
    }
  });

  test("star a routine, tag it on its page, and find it by both", async ({ page }) => {
    const list = await openRoutinesAsLena(page);
    const star = list.getByRole("button", { name: "Favourite Bodyweight circuit" });
    await star.click();
    await expect(star).toHaveAttribute("aria-pressed", "true");
    // Shown as pressed at once; until it is kept, another press does nothing.
    await expect(star).toHaveAttribute("aria-disabled", "false");
    await list
      .getByRole("group", { name: "Show" })
      .getByRole("button", { name: "Favourites" })
      .click();
    await expect(page).toHaveURL(/\?show=favourites$/);
    await expect(routineLinks(list)).toHaveText(["Bodyweight circuit"]);
    await expectNoAxeViolations(page);

    await list.getByRole("link", { name: "Bodyweight circuit" }).click();
    const favourite = page.getByRole("button", { name: "Favourite Bodyweight circuit" });
    await expect(favourite).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Add a tag" }).click();
    await page.getByRole("combobox", { name: "Add a tag" }).fill("Hotel");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.getByRole("button", { name: "Remove Hotel from your tags" })).toBeVisible();
    await expectNoAxeViolations(page);
    await favourite.click();
    await expect(favourite).toHaveAttribute("aria-pressed", "false");

    await rail(page).getByRole("link", { name: "Training" }).click();
    await page.getByRole("link", { name: "Routines", exact: true }).click();
    const filters = page.getByRole("region", { name: "Filters" });
    await filters.getByRole("button", { name: "Your tags" }).click();
    await filters.getByRole("checkbox", { name: "Hotel" }).click();
    // The address holds the tag's id, never its name.
    await expect(page).toHaveURL(/\?tag=[0-9a-f-]{36}$/);
    await expect(routineLinks(list)).toHaveText(["Bodyweight circuit"]);
    await page.reload();
    await expect(list.getByRole("button", { name: "Remove Tag: Hotel" })).toBeVisible();
  });
});
