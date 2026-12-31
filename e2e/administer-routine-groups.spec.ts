import { randomUUID, randomUUIDv7 } from "node:crypto";
import { PersonaKey } from "@wellkin/dev-seed";
import { expectNoAxeViolations } from "./axe.ts";
import { expect, type Page, test } from "./fixtures.ts";
import { firstNameOf } from "./greeting.ts";
import { type Invoke, invokerAs } from "./invoke.ts";
import { restoreTrainingAfterEach } from "./restore.ts";

restoreTrainingAfterEach(PersonaKey.Sparse);

// Unique per run: groups are retired, not deleted, after each test, and keep their names.
const unique = (name: string) => `${name} ${randomUUID().slice(0, 8)}`;

async function switchTo(page: Page, name: string) {
  await page.goto("/");
  await page.getByRole("button", { name: /^DEV · / }).click();
  await page
    .getByRole("tabpanel", { name: "Users" })
    .getByRole("button", { name: new RegExp(name) })
    .click();
  await expect(
    page.getByRole("heading", { level: 1, name: `Hello, ${firstNameOf(name)}` }),
  ).toBeVisible();
}

const asAdministrator = (page: Page) => switchTo(page, "Alex Admin");
const asUser = (page: Page) => switchTo(page, "Sam Sparse");

const GROUPS = "/training/administration/routine-groups";

/** The routines of the group open in the editor. */
const routinesIn = (page: Page) =>
  page
    .getByRole("region", { name: "Routines" })
    .getByRole("listitem")
    .filter({ has: page.getByRole("button", { name: /^Reorder / }) });

async function newGroup(page: Page, name: string) {
  await page.goto(GROUPS);
  await page.getByRole("link", { name: "New group" }).click();
  await page.getByRole("textbox", { name: "Name", exact: true }).fill(name);
}

/** Wellkin's routines, beside the group: open already for a new one. */
async function openLibrary(page: Page) {
  const library = page.getByRole("complementary", { name: "Routine library" });
  await expect(page.getByRole("region", { name: "Routines" })).toBeVisible();
  const open = page.getByRole("button", { name: "Add routines" });
  if (await open.isVisible()) await open.click();
  await expect(library).toBeVisible();
  return library;
}

async function addRoutines(page: Page, ...names: string[]) {
  const library = await openLibrary(page);
  for (const name of names) {
    await library.getByRole("button", { name: `Add ${name}`, exact: true }).click();
  }
}

/** By keyboard: in development the persona button lies over the save bar's corner. */
const pressSave = (page: Page) =>
  page.getByRole("button", { name: "Save", exact: true }).press("Enter");

async function saveGroup(page: Page) {
  await pressSave(page);
  await expect(page.getByText("Group saved")).toBeVisible();
  // A new group's address changes just after the message, and journeys come back to it.
  await expect(page).toHaveURL(/\/routine-groups\/[0-9a-f-]{36}/u);
}

async function idsOf(admin: Invoke, ...names: string[]) {
  const { items } = await admin("modules.training.listSystemRoutines", {});
  return names.map((name) => {
    const found = items.find((routine) => routine.name === name);
    if (!found) throw new Error(`No system routine is called ${name}`);
    return found.id;
  });
}

/** Adds a system routine of one plank, for a journey that retires it. */
async function plankRoutine(admin: Invoke, name: string) {
  const { items } = await admin("modules.training.listSystemExercises", {});
  const plank = items.find((exercise) => exercise.name === "Plank");
  if (!plank) throw new Error("The catalogue has no Plank");
  const { version } = await admin("modules.training.getExercise", { id: plank.id });
  const id = randomUUIDv7();
  await admin("modules.training.createSystemRoutine", {
    id,
    name,
    steps: [
      {
        id: randomUUIDv7(),
        kind: "exercise",
        exerciseId: plank.id,
        exerciseVersion: version,
        recovery: null,
        recoveryPer: "set",
        sets: [{ id: randomUUIDv7(), kind: "working", targets: {}, recovery: null }],
      },
    ],
  });
  return id;
}

/** Opens the users' routines, once their list has loaded. */
async function browse(page: Page) {
  await page.goto("/training/routines");
  const list = page.getByRole("region", { name: "Routines" });
  await expect(list.getByRole("link", { name: "Bodyweight circuit" })).toBeVisible();
  return list;
}

test("a group an administrator makes is what users see, in its order", async ({ page }) => {
  const name = unique("Two and one");
  await asAdministrator(page);
  await page.goto("/training/administration");
  await page
    .getByRole("navigation", { name: "Training catalogue" })
    .getByRole("link", { name: "Routine groups" })
    .click();
  await expect(page.getByRole("link", { name: "Three-day full body" })).toBeVisible();
  await expectNoAxeViolations(page);
  await page.getByRole("link", { name: "New group" }).click();
  await page.getByRole("textbox", { name: "Name", exact: true }).fill(name);
  await page.getByRole("combobox", { name: "Level" }).selectOption({ label: "Beginner" });
  await page.getByRole("button", { name: "Add a description" }).click();
  await page.getByRole("textbox", { name: "Description" }).fill("Two of one sort, then another.");
  // The full body routines are in the seeded group too.
  await addRoutines(page, "Full body one", "Full body two");
  const library = await openLibrary(page);
  await library.getByRole("button", { name: "Bodyweight circuit", exact: true }).click();
  const preview = page.getByRole("complementary", { name: "Routine preview" });
  await expect(preview.getByText("Equipment", { exact: true })).toBeVisible();
  await expectNoAxeViolations(page);
  await preview.getByRole("button", { name: "Add to group" }).click();
  await preview.getByRole("button", { name: "Close preview" }).click();
  await page.getByRole("button", { name: "Actions for Bodyweight circuit" }).click();
  await page.getByRole("menuitem", { name: "Move up" }).click();
  await expect(routinesIn(page).nth(1)).toContainText("Bodyweight circuit");
  const handle = page.getByRole("button", { name: "Reorder Bodyweight circuit" });
  await handle.press("Space");
  await handle.press("ArrowUp");
  await expect(routinesIn(page).nth(0)).toContainText("Bodyweight circuit");
  await handle.press("Escape");
  await expect(routinesIn(page).nth(1)).toContainText("Bodyweight circuit");
  await expectNoAxeViolations(page);
  await saveGroup(page);

  await asUser(page);
  const list = await browse(page);
  await list.getByRole("link", { name }).click();
  const group = page.getByRole("article", { name });
  await expect(group.getByRole("listitem").getByRole("link")).toHaveText([
    "Full body one",
    "Bodyweight circuit",
    "Full body two",
  ]);
  await expect(group.getByText("Beginner").first()).toBeVisible();
  await expect(group.getByText("Two of one sort, then another.")).toBeVisible();
  await expect(group.getByText(/min each/)).toBeVisible();
  await expect(group.getByText("Primary muscles, working sets in total")).toBeVisible();

  await group.getByRole("link", { name: "Full body one" }).click();
  await page.getByRole("button", { name: "Next routine" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Bodyweight circuit" })).toBeVisible();
  await page.getByRole("button", { name: "Next routine" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Full body two" })).toBeVisible();
  await page.getByRole("button", { name: "Previous routine" }).click();
  await expect(page.getByText("2 of 3")).toBeVisible();
});

test("a retired group leaves its routines, and comes back as it was", async ({ page, stack }) => {
  const admin = invokerAs(PersonaKey.Admin, stack.apiUrl);
  const name = unique("Out and back");
  await asAdministrator(page);
  await newGroup(page, name);
  await addRoutines(page, "Full body two", "Full body one");
  await saveGroup(page);
  const editor = page.url();

  await page.getByRole("button", { name: "Actions for this group" }).click();
  await page.getByRole("menuitem", { name: "Retire" }).click();
  const confirm = page.getByRole("alertdialog", { name: `Retire ${name}?` });
  await expect(confirm).toContainText("Its routines stay in the catalogue.");
  await confirm.getByRole("button", { name: "Retire" }).click();
  await expect(page.getByText("This group is retired. Restore it to list it again.")).toBeVisible();
  await expectNoAxeViolations(page);

  await asUser(page);
  const without = await browse(page);
  await expect(without.getByRole("link", { name })).toHaveCount(0);
  await expect(without.getByRole("link", { name: "Full body one" })).toBeVisible();
  await expect(without.getByRole("link", { name: "Full body two" })).toBeVisible();

  await asAdministrator(page);
  await page.goto(editor);
  await page.getByRole("button", { name: "Restore" }).click();
  await expect(page.getByText("Both routines are ready to use.")).toBeVisible();

  await asUser(page);
  await (await browse(page)).getByRole("link", { name }).click();
  await expect(
    page.getByRole("article", { name }).getByRole("listitem").getByRole("link"),
  ).toHaveText(["Full body two", "Full body one"]);

  const { items } = await admin("modules.training.listSystemRoutineGroups", {});
  expect(items.find((group) => group.name === name)?.retiredAt).toBeNull();
});

test("a user can't change a group, and a copy from one is only their own", async ({
  page,
  stack,
}) => {
  const user = invokerAs(PersonaKey.Sparse, stack.apiUrl);
  const [fullBodyOne] = await idsOf(invokerAs(PersonaKey.Admin, stack.apiUrl), "Full body one");
  if (!fullBodyOne) throw new Error("The seed has no Full body one");
  const { tag } = await user("modules.training.addRoutinePersonalTag", {
    routine: fullBodyOne,
    name: "Hotel",
  });
  await asUser(page);
  await page.goto(GROUPS);
  await expect(page.getByRole("link", { name: "New group" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Routine groups" })).toHaveCount(0);

  await (await browse(page)).getByRole("link", { name: "Three-day full body" }).click();
  const group = page.getByRole("article", { name: "Three-day full body" });
  await group.getByRole("link", { name: "Full body one" }).click();
  await expect(page.getByRole("button", { name: "Remove Hotel from your tags" })).toBeVisible();
  await page.getByRole("button", { name: "Make a copy" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Full body one (copy)" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add a tag" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Remove Hotel from your tags" })).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "In this group" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^Part of/ })).toHaveCount(0);
  await user("modules.training.removeRoutinePersonalTag", { routine: fullBodyOne, tag: tag.id });

  await expect(
    user("modules.training.createRoutineGroup", {
      id: randomUUIDv7(),
      name: unique("Not theirs"),
      routines: [fullBodyOne],
    }),
  ).rejects.toThrow();
});

test("a group keeps a routine and its own name, and is hidden until it has two", async ({
  page,
  stack,
}) => {
  const admin = invokerAs(PersonaKey.Admin, stack.apiUrl);
  const name = unique("One at first");
  await asAdministrator(page);
  await newGroup(page, "THREE-DAY FULL BODY");
  await pressSave(page);
  await expect(page.getByText("Add at least one routine to save this group.")).toBeVisible();
  await expectNoAxeViolations(page);

  await addRoutines(page, "Full body one");
  await expect(page.getByText("Hidden after saving")).toBeVisible();
  await pressSave(page);
  await expect(page.getByText("Another group has this name.")).toBeVisible();
  await page.getByRole("textbox", { name: "Name", exact: true }).fill(name);
  await saveGroup(page);
  await expect(page.getByText("Hidden from users")).toBeVisible();
  // Nothing to move it past, and it can't be taken out.
  await expect(page.getByRole("button", { name: "Actions for Full body one" })).toHaveCount(0);
  await expect(page.getByText(/^A group keeps at least one routine\./)).toBeVisible();
  const editor = page.url();

  await asUser(page);
  await expect((await browse(page)).getByRole("link", { name })).toHaveCount(0);

  await asAdministrator(page);
  await page.goto(editor);
  await addRoutines(page, "Full body two");
  await expect(page.getByText("Hidden now, visible after saving")).toBeVisible();
  await saveGroup(page);
  await asUser(page);
  await expect((await browse(page)).getByRole("link", { name })).toBeVisible();
  const { items } = await admin("modules.training.listSystemRoutineGroups", {});
  expect(items.find((group) => group.name === name)?.visible).toBe(true);
});

test("retiring one of a group's two routines says it hides the group, and it does", async ({
  page,
  stack,
}) => {
  const admin = invokerAs(PersonaKey.Admin, stack.apiUrl);
  const routine = unique("Short plank");
  const name = unique("Plank and more");
  const plank = await plankRoutine(admin, routine);
  const [other] = await idsOf(admin, "Full body one");
  if (!other) throw new Error("The seed has no Full body one");
  await admin("modules.training.createRoutineGroup", {
    id: randomUUIDv7(),
    name,
    routines: [plank, other],
  });
  await asUser(page);
  await expect((await browse(page)).getByRole("link", { name })).toBeVisible();

  await asAdministrator(page);
  await page.goto(`/training/administration/routines/${plank}`);
  await expect(page.getByRole("link", { name })).toBeVisible();
  await page.getByRole("button", { name: "More actions" }).click();
  await page.getByRole("menuitem", { name: "Retire" }).click();
  const confirm = page.getByRole("alertdialog", { name: `Retire ${routine}?` });
  await expect(confirm.getByRole("listitem").filter({ hasText: name })).toContainText(
    "Will be hidden from users",
  );
  await expectNoAxeViolations(page);
  await confirm.getByRole("button", { name: "Retire" }).click();
  await expect(confirm).toHaveCount(0);

  await asUser(page);
  await expect((await browse(page)).getByRole("link", { name })).toHaveCount(0);

  // It keeps its place in the group, and can't go in another.
  await asAdministrator(page);
  await page.goto(GROUPS);
  await page.getByRole("link", { name }).click();
  await expect(routinesIn(page).filter({ hasText: routine })).toContainText("Retired");
  await newGroup(page, unique("Without it"));
  const library = await openLibrary(page);
  await expect(library.getByRole("button", { name: "Add Full body one" })).toBeVisible();
  await expect(library.getByRole("button", { name: `Add ${routine}` })).toHaveCount(0);
});
