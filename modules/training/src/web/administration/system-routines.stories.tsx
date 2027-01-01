import { delay, http } from "msw";
import { toast } from "@wellkin/core/web";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { failure } from "../exercises-page.fixtures.tsx";
import {
  type Canvas,
  DESKTOP,
  FRAME,
  opened,
  PHONE,
  routineNamed,
  routinesApi,
} from "../routines/routines-page.fixtures.tsx";
import { button, body, expectFocusOn } from "../routines/routine-actions.fixtures.ts";
import {
  CatalogueAt,
  GROUPS_USING,
  groupsUsingApi,
  IN_GROUPS,
  NOT_READY,
  RETIRED,
  SYSTEM_ROUTINES,
  vocabulariesApi,
} from "./system-routines.fixtures.tsx";

// The Training catalogue's Routines tab: the users' list and page over Wellkin's routines.

const ROUTINES = "/training/administration/routines";
const pageOf = ({ full }: { full: { id: string } }) => `${ROUTINES}/${full.id}`;
const CORE = routineNamed("Core basics");

const meta = preview.meta({
  title: "Training/Administration/Routines",
  component: CatalogueAt,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    msw.use(
      vocabulariesApi,
      groupsUsingApi(),
      ...routinesApi(SYSTEM_ROUTINES, "metric", undefined, administered),
    );
    return () => toast.dismissAll();
  },
});
const administered = { isAdministered: true };

const listIn = async (canvas: Canvas) =>
  within(await canvas.findByRole("region", { name: "Routines" }));

// Every system routine, one that isn't ready too, and nothing of the administrator's own:
// favourites, tags, copies or whether their equipment fits.
export const Routines = meta.story({
  play: async ({ canvas }) => {
    const list = await listIn(canvas);
    await expect(canvas.getByRole("link", { name: "Routines", current: "page" })).toBeVisible();
    await expect(list.getByRole("link", { name: "New routine" })).toHaveAttribute(
      "href",
      `${ROUTINES}/new`,
    );
    await expect(list.getByRole("link", { name: "Core basics" })).toHaveAttribute(
      "href",
      pageOf(CORE),
    );
    const row = list.getByRole("link", { name: "Travel day" }).closest("li");
    await expect(within(row ?? document.body).getByText("Not ready")).toBeVisible();
    await expect(list.queryByRole("link", { name: "Old push day" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: /favourite/i })).toBeNull();
    await expect(canvas.queryByRole("group", { name: "Show" })).toBeNull();
    await expect(canvas.queryByText(/Fits my equipment|List your equipment/)).toBeNull();
  },
});
export const PhoneRoutines = meta.story({ ...Routines.input, globals: PHONE });

// An exercise Wellkin retired marks the routines that use it, and a filter finds them.
const MARK = "Includes a retired exercise";
export const WithRetiredExercise = meta.story({
  beforeEach: ({ msw }) => {
    const marked = {
      full: { ...CORE.full, hasRetiredExercise: true },
      summary: { ...CORE.summary, hasRetiredExercise: true },
    };
    const routines = SYSTEM_ROUTINES.map((routine) => (routine === CORE ? marked : routine));
    msw.use(...routinesApi(routines, "metric", undefined, administered));
  },
  play: async ({ canvas }) => {
    const list = await listIn(canvas);
    const row = (await list.findByRole("link", { name: "Core basics" })).closest("li");
    await expect(row).toHaveTextContent(MARK);
    await userEvent.click(canvas.getByRole("checkbox", { name: MARK }));
    await waitFor(() => expect(list.queryByRole("link", { name: "Travel day" })).toBeNull());
    await expect(list.getByRole("link", { name: "Core basics" })).toBeVisible();
  },
});

// Whose to show is the users' own choice, which this list doesn't offer.
export const AddressedAsYours = meta.story({
  args: { at: `${ROUTINES}?show=yours` },
  play: async ({ canvas }) => {
    const list = await listIn(canvas);
    await expect(await list.findByRole("link", { name: "Core basics" })).toBeVisible();
    await userEvent.click(list.getByRole("link", { name: "Core basics" }));
    await opened(canvas, "Core basics");
    await expect(canvas.getByRole("link", { name: "All routines" })).toBeVisible();
  },
});
// Show retired routines lists a retired one, whose page offers only Restore.
export const ShowRetired = meta.story({
  play: async ({ canvas }) => {
    const list = await listIn(canvas);
    await userEvent.click(canvas.getByRole("checkbox", { name: "Show retired routines" }));
    await userEvent.click(await list.findByRole("link", { name: "Old push day" }));
    await opened(canvas, "Old push day");
    await expect(button(canvas, "Restore")).toBeVisible();
    await expect(canvas.queryByRole("link", { name: "Edit" })).toBeNull();
    await userEvent.click(button(canvas, "Restore"));
    await expect(await canvas.findByRole("link", { name: "Edit" })).toBeVisible();
  },
});

export const Page = meta.story({
  args: { at: pageOf(CORE) },
  play: async ({ canvas }) => {
    await opened(canvas, "Core basics");
    await expect(canvas.getByRole("link", { name: "Edit" })).toHaveAttribute(
      "href",
      `${pageOf(CORE)}/edit`,
    );
    const [exercise] = CORE.full.exercises;
    if (!exercise?.name) throw new Error("Core basics has exercises");
    await expect(canvas.getAllByRole("link", { name: exercise.name })[0]).toHaveAttribute(
      "href",
      `/training/administration/exercises/${exercise.id}`,
    );
    await expect(canvas.queryByRole("button", { name: "Make a copy" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: /favourite/i })).toBeNull();
    await expect(canvas.queryByText("Your tags")).toBeNull();
    await expect(canvas.queryByRole("link", { name: "List your equipment" })).toBeNull();
    await userEvent.click(canvas.getByRole("link", { name: "Find routines by muscle" }));
    await expect(await listIn(canvas)).toBeTruthy();
    await expect(canvas.getByRole("link", { name: "Routines", current: "page" })).toBeVisible();
  },
});
export const PhonePage = meta.story({
  args: { at: pageOf(CORE) },
  globals: PHONE,
  play: async ({ canvas }) => {
    await opened(canvas, "Core basics");
  },
});

export const NotReadyPage = meta.story({
  args: { at: pageOf(NOT_READY) },
  play: async ({ canvas }) => {
    await opened(canvas, "Travel day");
    await expect(canvas.getByText("Not ready")).toBeVisible();
    await expect(canvas.getByText(/Add an exercise/)).toBeVisible();
  },
});

// Retire asks first; keeping it changes nothing. Restore acts at once.
export const RetireAsksFirst = meta.story({
  args: { at: pageOf(CORE) },
  play: async ({ canvas }) => {
    await opened(canvas, "Core basics");
    const ask = async () => {
      await userEvent.click(button(canvas, "More actions"));
      await userEvent.click(await screen.findByRole("menuitem", { name: "Retire" }));
      return within(await screen.findByRole("alertdialog", { name: "Retire Core basics?" }));
    };
    const first = await ask();
    await expect(
      first.getByText("Users can't find it any more. Anyone already using it can keep using it."),
    ).toBeVisible();
    await userEvent.click(first.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    await expect(canvas.getByRole("link", { name: "Edit" })).toBeVisible();

    const second = await ask();
    await userEvent.click(second.getByRole("button", { name: "Retire" }));
    await userEvent.click(await canvas.findByRole("button", { name: "Restore" }));
    await expect(await body().findByText("Routine restored")).toBeVisible();
    await expect(await canvas.findByRole("link", { name: "Edit" })).toBeVisible();
    await expectFocusOn(canvas, "Core basics");
  },
});
export const RetireDialog = meta.story({
  args: { at: pageOf(CORE) },
  play: async ({ canvas }) => {
    await opened(canvas, "Core basics");
    await userEvent.click(button(canvas, "More actions"));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Retire" }));
    await expect(
      await screen.findByRole("alertdialog", { name: "Retire Core basics?" }),
    ).toBeVisible();
  },
});
export const PhoneRetireDialog = meta.story({ ...RetireDialog.input, globals: PHONE });

// Its page lists the groups it is in, each leading to its editor; one in none says so.
export const PageInGroups = meta.story({
  args: { at: pageOf(CORE) },
  beforeEach: ({ msw }) => msw.use(groupsUsingApi(IN_GROUPS)),
  play: async ({ canvas }) => {
    await opened(canvas, "Core basics");
    const groups = within(await canvas.findByRole("list", { name: "Routine groups" }));
    await expect(groups.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Full-body basics",
      "Upper and lower split",
      "Winter training",
    ]);
    await expect(groups.getByRole("link", { name: "Winter training" })).toHaveAttribute(
      "href",
      `/training/administration/routine-groups/${IN_GROUPS[2]?.id}`,
    );
  },
});
export const PhonePageInGroups = meta.story({ ...PageInGroups.input, globals: PHONE });
export const PageInNoGroup = meta.story({
  args: { at: pageOf(CORE) },
  play: async ({ canvas }) => {
    await opened(canvas, "Core basics");
    await expect(await canvas.findByText("This routine isn't in a group.")).toBeVisible();
  },
});

const NEVER_READ = http.post(GROUPS_USING, async () => {
  await delay("infinite");
});
const NOT_READ = http.post(GROUPS_USING, () => failure("internal", 500));
// Until its groups are read, and if they can't be, the rest of the page is as ever.
export const PageGroupsLoading = meta.story({
  args: { at: pageOf(CORE) },
  beforeEach: ({ msw }) => msw.use(NEVER_READ),
  play: async ({ canvas }) => {
    await opened(canvas, "Core basics");
    const groups = within(canvas.getByRole("region", { name: "Routine groups" }));
    await expect(await groups.findByRole("status", { name: "Loading" })).toBeVisible();
  },
});
export const PageGroupsNotLoaded = meta.story({
  args: { at: pageOf(CORE) },
  beforeEach: ({ msw }) => msw.use(NOT_READ),
  play: async ({ canvas }) => {
    await opened(canvas, "Core basics");
    await expect(
      await canvas.findByText("The groups this routine is in couldn't be loaded."),
    ).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Try again" })).toBeVisible();
  },
});

const askToRetire = async (canvas: Canvas) => {
  await opened(canvas, "Core basics");
  await userEvent.click(button(canvas, "More actions"));
  await userEvent.click(await screen.findByRole("menuitem", { name: "Retire" }));
  return within(await screen.findByRole("alertdialog", { name: "Retire Core basics?" }));
};
// Retiring it names its groups, and which of them users lose with it.
export const RetireInGroups = meta.story({
  ...PageInGroups.input,
  play: async ({ canvas }) => {
    const asked = await askToRetire(canvas);
    const groups = within(await asked.findByRole("list", { name: "Routine groups" }));
    await expect(groups.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Full-body basics",
      "Upper and lower splitWill be hidden from users",
      "Winter training",
    ]);
    await expect(groups.getAllByRole("link")).toHaveLength(3);
    await expect(asked.getByRole("button", { name: "Retire" })).toBeEnabled();
  },
});
export const PhoneRetireInGroups = meta.story({ ...RetireInGroups.input, globals: PHONE });
// Which groups it is in comes before the answer: until they are read, Retire waits.
export const RetireGroupsLoading = meta.story({
  args: { at: pageOf(CORE) },
  beforeEach: ({ msw }) => msw.use(NEVER_READ),
  play: async ({ canvas }) => {
    const asked = await askToRetire(canvas);
    await expect(await asked.findByRole("status", { name: "Loading" })).toBeVisible();
    await expect(asked.getByRole("button", { name: "Retire" })).toBeDisabled();
  },
});
// Not knowing its groups says so, and never stops the routine from being retired.
export const RetireGroupsNotLoaded = meta.story({
  args: { at: pageOf(CORE) },
  beforeEach: ({ msw }) => msw.use(NOT_READ),
  play: async ({ canvas }) => {
    const asked = await askToRetire(canvas);
    await expect(
      await asked.findByText("The groups this routine is in couldn't be loaded."),
    ).toBeVisible();
    await expect(asked.getByRole("button", { name: "Retire" })).toBeEnabled();
  },
});
export const RetireGroupsLoadedAgain = meta.story({
  ...RetireGroupsNotLoaded.input,
  play: async (context) => {
    await RetireGroupsNotLoaded.input.play?.(context);
    context.msw.use(groupsUsingApi(IN_GROUPS));
    const asked = within(screen.getByRole("alertdialog"));
    await userEvent.click(asked.getByRole("button", { name: "Try again" }));
    await expect(await asked.findByRole("link", { name: "Winter training" })).toBeVisible();
  },
});

export const RetiredPage = meta.story({
  args: { at: pageOf(RETIRED) },
  play: async ({ canvas }) => {
    await opened(canvas, "Old push day");
    await expect(
      canvas.getByText("Retired: users can't find it. Restore it to list it again."),
    ).toBeVisible();
  },
});
