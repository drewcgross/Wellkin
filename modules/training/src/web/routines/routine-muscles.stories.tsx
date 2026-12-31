import { expect, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { hoverForShot } from "../../../../../.storybook/shoot-hover.ts";
import { at, type Canvas, listOf, openSheet, panelOf, rows } from "./routine-filters.fixtures.tsx";
import {
  DESKTOP,
  focusByKeyboard,
  FRAME,
  opened,
  pageOf,
  PHONE,
  RoutedRoutines,
  routinesApi,
  type StoryRouter,
} from "./routines-page.fixtures.tsx";

// Finding routines by muscle: on the figure or by name, to work or to avoid, and from a routine.

const meta = preview.meta({
  title: "Training/Routines/Muscles",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi());
  },
});

const TABLET = { viewport: { value: "w820" } } as const;
const SMALL_PHONE = { viewport: { value: "w320" } } as const;
const LOWER_BACK = at("?work=lower-back");

const musclesIn = async (canvas: Canvas) =>
  within(await canvas.findByRole("region", { name: "Muscles" }));
/** The regions of the figure drawn for the muscle group `id`, in what `within` holds. */
const regions = (group: Canvas, id: string) =>
  group
    .getAllByTestId("muscle-figure")
    .flatMap((figure: HTMLElement) => [
      ...figure.querySelectorAll<SVGPathElement>(`[data-muscle="${id}"]`),
    ]);
const region = (group: Canvas, id: string): SVGPathElement => {
  const [first] = regions(group, id);
  if (first === undefined) throw new Error(`The figure doesn't draw ${id}`);
  return first;
};
const groupRows = (list: Canvas, name: string) =>
  within(list.getByRole("region", { name }))
    .getAllByRole("link")
    .map((link: HTMLElement) => link.textContent);
const rowOf = (list: Canvas, name: string) => {
  const row = list.getByRole("link", { name }).closest("li");
  if (row === null) throw new Error(`${name} isn't in the list`);
  return row;
};

const PRIMARILY = [
  "Back and core",
  "Deadlift day",
  "Pull day with notes",
  "Core basics",
  "Hips and core",
  "Full body two",
];
const SECONDARILY = [
  "Lower body strength",
  "Row, lift and run",
  "Twelve-station circuit",
  "Upper body strength",
  "Upper body superset",
];

/** What working the lower back finds: most working sets first, then those it is secondary in. */
async function lowerBackFound(canvas: Canvas) {
  const list = await listOf(canvas);
  await expect(list.getByRole("status")).toHaveTextContent(
    "11 routines · 7 hidden because their muscles aren't all specified",
  );
  await expect(groupRows(list, "Primarily works lower back")).toEqual(PRIMARILY);
  await expect(groupRows(list, "Secondarily works lower back")).toEqual(SECONDARILY);
  await expect(rowOf(list, "Back and core")).toHaveTextContent("6 sets for lower back");
  await expect(rowOf(list, "Upper body superset")).not.toHaveTextContent("for lower back");
  return list;
}

// The approved boards.

export const Work = meta.story({
  args: LOWER_BACK,
  parameters: { board: "41-muscle" },
  play: async ({ canvas }) => {
    const list = await lowerBackFound(canvas);
    const status = await within(rowOf(list, "Deadlift day")).findByRole("button", {
      name: /equipment/i,
    });
    await userEvent.click(status);
    await expect(status).toHaveAttribute("aria-expanded", "true");
    await expect(list.getByRole("button", { name: "Remove Work: lower back" })).toBeVisible();
    await userEvent.click(document.body);
  },
});
export const Wide = meta.story({
  args: LOWER_BACK,
  parameters: { board: "42-wide" },
  globals: { viewport: { value: "w1920" } },
  play: async ({ canvas }) => {
    await lowerBackFound(canvas);
  },
});
export const PhoneMuscles = meta.story({
  args: LOWER_BACK,
  globals: PHONE,
  parameters: { board: "45-phone-muscles" },
  play: async ({ canvas }) => {
    const sheet = await openSheet(canvas, "Muscles");
    await expect(sheet.getByRole("status")).toHaveTextContent("11 routines");
    // In the sheet the names start open: they are the way in without a pointer.
    await expect(sheet.getByRole("button", { name: "Lower back" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(sheet.getByRole("button", { name: "Show results" })).toBeVisible();
    await userEvent.click(document.body);
  },
});
export const PhoneResults = meta.story({
  args: LOWER_BACK,
  globals: PHONE,
  parameters: { board: "47-phone-results" },
  play: async ({ canvas }) => {
    const list = await lowerBackFound(canvas);
    await expect(list.getByRole("button", { name: "Muscles" })).toHaveAccessibleDescription(
      "1 muscle chosen",
    );
    await expect(list.getByRole("button", { name: "Filters" })).not.toHaveAccessibleDescription();
  },
});
export const Tablet = meta.story({
  args: LOWER_BACK,
  globals: TABLET,
  parameters: { board: "62-820" },
  play: async ({ canvas }) => {
    await lowerBackFound(canvas);
    await expect(canvas.queryByRole("region", { name: "Filters" })).toBeNull();
  },
});
export const SmallPhone = meta.story({
  args: LOWER_BACK,
  globals: SMALL_PHONE,
  parameters: { board: "64-phone320" },
  play: async ({ canvas }) => {
    await lowerBackFound(canvas);
  },
});

/** From a routine's own way to the others that work its muscles: none is chosen for the user. */
async function findByMuscleFrom(canvas: Canvas, name: string) {
  await opened(canvas, name);
  await userEvent.click(canvas.getByRole("link", { name: "Find routines by muscle" }));
}
const FROM_A_ROUTINE = {
  entries: [`${pageOf("Upper body superset")}?show=yours&level=beginner`],
};
export const FromARoutine = meta.story({
  args: FROM_A_ROUTINE,
  parameters: { board: "48-context" },
  play: async ({ canvas }) => {
    await findByMuscleFrom(canvas, "Upper body superset");
    const muscles = await musclesIn(canvas);
    const source = within(await muscles.findByRole("group", { name: "Upper body superset" }));
    await expect(source.getByText("Primary muscles in")).toBeVisible();
    await expect(source.getByText(/^Chest, triceps, upper back/)).toBeVisible();
    await expect(region(muscles, "chest")).toHaveClass("fill-figure-secondary");
    const list = await listOf(canvas);
    await expect(list.getByRole("status")).toHaveTextContent("26 routines");
    await expect(list.queryByRole("list", { name: "Chosen filters" })).toBeNull();
    await userEvent.click(document.body);
  },
});
export const PhoneFromARoutine = meta.story({
  args: FROM_A_ROUTINE,
  globals: PHONE,
  parameters: { board: "49-phone-context" },
  play: async ({ canvas }) => {
    await findByMuscleFrom(canvas, "Upper body superset");
    const sheet = within(await canvas.findByRole("dialog", { name: "Muscles" }));
    await expect(sheet.getByRole("group", { name: "Upper body superset" })).toBeVisible();
    await expect(sheet.getByRole("status")).toHaveTextContent("26 routines");
    await userEvent.click(document.body);
  },
});

// Choosing.

// Everything the figure offers is offered by name, from the keyboard.
export const ByName = meta.story({
  play: async ({ canvas }) => {
    const muscles = await musclesIn(canvas);
    await expect(muscles.queryByRole("button", { name: "Lower back" })).toBeNull();
    await focusByKeyboard(muscles.getByRole("button", { name: "Choose by name" }));
    await userEvent.keyboard("{Enter}");
    const lowerBack = muscles.getByRole("button", { name: "Lower back" });
    await focusByKeyboard(lowerBack);
    await userEvent.keyboard(" ");
    await waitFor(() => expect(lowerBack).toHaveAttribute("aria-pressed", "true"));
    await expect(lowerBack).toHaveFocus();
    await expect(lowerBack).toHaveAccessibleDescription("Work");
    await expect(region(muscles, "lower-back")).toHaveClass("fill-figure-primary");
    await lowerBackFound(canvas);
    // Closed again, the choice stays.
    await userEvent.click(muscles.getByRole("button", { name: "Choose by name" }));
    await expect(muscles.queryByRole("button", { name: "Lower back" })).toBeNull();
    await lowerBackFound(canvas);
  },
});

// The figure takes a pointer, to work and then to avoid: a muscle is one or the other.
export const OnTheFigure = meta.story({
  play: async ({ canvas }) => {
    const muscles = await musclesIn(canvas);
    const list = await listOf(canvas);
    await userEvent.click(region(muscles, "chest"));
    await waitFor(() =>
      expect(list.getByRole("button", { name: "Remove Work: chest" })).toBeVisible(),
    );
    await userEvent.click(muscles.getByRole("button", { name: "Avoid" }));
    await expect(muscles.getByText(/^Choose muscles to leave out/)).toBeVisible();
    await userEvent.click(region(muscles, "chest"));
    await waitFor(() =>
      expect(list.getByRole("button", { name: "Remove Avoid: chest" })).toBeVisible(),
    );
    await expect(list.queryByRole("button", { name: "Remove Work: chest" })).toBeNull();
    await expect(region(muscles, "chest").getAttribute("fill")).toMatch(/^url\(#/);
    await userEvent.click(region(muscles, "chest"));
    await waitFor(() => expect(list.getByRole("status")).toHaveTextContent("26 routines"));
  },
});

// Several count each set once, however many of them it works.
export const WorkSeveral = meta.story({
  args: at("?work=chest&work=triceps"),
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(
      within(list.getByRole("region", { name: "Primarily works these muscles" })).getByRole(
        "link",
        { name: "Upper body superset" },
      ),
    ).toBeVisible();
    await expect(
      within(rowOf(list, "Upper body superset")).getByText("4 sets for these muscles"),
    ).toBeVisible();
  },
});

// Avoid hides what primarily works a muscle, and says where it is still worked. A stretch isn't
// work: a mobility routine is never hidden, nor said to work it.
export const Avoid = meta.story({
  args: at("?avoid=lower-back"),
  play: async ({ canvas }) => {
    const muscles = await musclesIn(canvas);
    await expect(muscles.getByRole("button", { name: "Avoid" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await userEvent.click(muscles.getByRole("button", { name: "Choose by name" }));
    const list = await listOf(canvas);
    const found = rows(list);
    for (const name of PRIMARILY) await expect(found).not.toContain(name);
    // One that doesn't say every muscle may primarily work it: it is counted, not listed.
    await expect(found).not.toContain("Row, lift and run");
    for (const name of SECONDARILY.filter((one) => one !== "Row, lift and run")) {
      await expect(rowOf(list, name)).toHaveTextContent("Secondarily works lower back");
    }
    await expect(found).toContain("Hip and shoulder mobility");
    await expect(rowOf(list, "Hip and shoulder mobility")).not.toHaveTextContent("Secondarily");
    await expect(list.getByRole("status")).toHaveTextContent("hidden because their muscles");
    await userEvent.click(document.body);
  },
});

// From a routine to others.

const chosenFrom = (action: "Work these" | "Avoid these", chip: string, mode: string) => ({
  args: FROM_A_ROUTINE,
  play: async ({ canvas }: { canvas: Canvas }) => {
    await findByMuscleFrom(canvas, "Upper body superset");
    const muscles = await musclesIn(canvas);
    await userEvent.click(await muscles.findByRole("button", { name: action }));
    const list = await listOf(canvas);
    await waitFor(() => expect(list.getByRole("button", { name: chip })).toBeVisible());
    // The offer goes once it is taken; the keyboard stays with the muscles.
    await expect(muscles.queryByRole("group", { name: "Upper body superset" })).toBeNull();
    await expect(canvas.getByRole("region", { name: "Muscles" })).toHaveFocus();
    await expect(muscles.getByRole("button", { name: mode })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  },
});
export const WorkThese = meta.story(chosenFrom("Work these", "Remove Work: chest", "Work"));
export const AvoidThese = meta.story(chosenFrom("Avoid these", "Remove Avoid: chest", "Avoid"));

export const StopShowing = meta.story({
  args: FROM_A_ROUTINE,
  play: async ({ canvas }) => {
    await findByMuscleFrom(canvas, "Upper body superset");
    const muscles = await musclesIn(canvas);
    await userEvent.click(
      await muscles.findByRole("button", { name: "Stop showing these muscles" }),
    );
    await waitFor(() =>
      expect(muscles.queryByRole("group", { name: "Upper body superset" })).toBeNull(),
    );
    await expect(region(muscles, "chest")).toHaveClass("fill-figure-neutral");
    await expect(canvas.getByRole("region", { name: "Muscles" })).toHaveFocus();
    await expect((await listOf(canvas)).getByRole("status")).toHaveTextContent("26 routines");
  },
});

// Its name leads back to it, and the way back to the list finds the sheet closed.
export const PhoneBackToTheRoutine = meta.story({
  args: FROM_A_ROUTINE,
  globals: PHONE,
  play: async ({ canvas }) => {
    await findByMuscleFrom(canvas, "Upper body superset");
    const sheet = within(await canvas.findByRole("dialog", { name: "Muscles" }));
    await userEvent.click(sheet.getByRole("link", { name: "Upper body superset" }));
    await expect(await opened(canvas, "Upper body superset")).toBeVisible();
    await userEvent.click(canvas.getByRole("link", { name: "All routines" }));
    await listOf(canvas);
    await expect(canvas.queryByRole("dialog")).toBeNull();
  },
});

// So does the browser's Back: the sheet belongs to the visit that opened it.
let router: StoryRouter | undefined;
export const PhoneBrowserBack = meta.story({
  args: {
    ...FROM_A_ROUTINE,
    onRouter: (made) => {
      router = made;
    },
  },
  globals: PHONE,
  play: async ({ canvas }) => {
    await findByMuscleFrom(canvas, "Upper body superset");
    await expect(await canvas.findByRole("dialog", { name: "Muscles" })).toBeVisible();
    await router?.navigate(-1);
    await expect(await opened(canvas, "Upper body superset")).toBeVisible();
    await userEvent.click(canvas.getByRole("link", { name: "Back to results" }));
    await listOf(canvas);
    await expect(canvas.queryByRole("dialog")).toBeNull();
  },
});

export const MobilitySource = meta.story({
  args: { entries: [pageOf("Hip and shoulder mobility")] },
  play: async ({ canvas }) => {
    await findByMuscleFrom(canvas, "Hip and shoulder mobility");
    await expect(await (await musclesIn(canvas)).findByText("Muscles stretched in")).toBeVisible();
  },
});

// A muscle or a routine the address can't mean chooses nothing.
export const UnknownMuscle = meta.story({
  args: at("?work=tail&muscles-of=gone"),
  play: async ({ canvas }) => {
    await expect((await listOf(canvas)).getByRole("status")).toHaveTextContent("26 routines");
  },
});

// Each sheet clears its own choices; Clear filters beside the count clears both.
export const PhoneMusclesCleared = meta.story({
  args: at("?work=lower-back&level=beginner"),
  globals: PHONE,
  play: async ({ canvas }) => {
    const sheet = await openSheet(canvas, "Muscles");
    await userEvent.click(sheet.getByRole("button", { name: "Clear muscles" }));
    await waitFor(() =>
      expect(sheet.getByRole("button", { name: "Lower back" })).toHaveAttribute(
        "aria-pressed",
        "false",
      ),
    );
    await userEvent.click(sheet.getByRole("button", { name: "Show results" }));
    const list = await listOf(canvas);
    await waitFor(() => expect(list.getByRole("button", { name: "Muscles" })).toHaveFocus());
    await expect(list.getByRole("button", { name: "Remove Beginner" })).toBeVisible();
  },
});
export const ClearedWithFilters = meta.story({
  args: at("?avoid=chest&level=beginner"),
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await userEvent.click(list.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => expect(list.getByRole("status")).toHaveTextContent("26 routines"));
    await expect(list.queryByRole("list", { name: "Chosen filters" })).toBeNull();
  },
});

export const TabletMuscles = meta.story({
  args: at("?work=chest&avoid=lower-back"),
  globals: TABLET,
  play: async ({ canvas }) => {
    const sheet = await openSheet(canvas, "Muscles");
    await expect(sheet.getByRole("button", { name: "Lower back" })).toHaveAccessibleDescription(
      "Avoid",
    );
    await userEvent.click(document.body);
  },
});
export const SmallPhoneMuscles = meta.story({
  globals: SMALL_PHONE,
  play: async ({ canvas }) => {
    await expect(
      (await openSheet(canvas, "Muscles")).getByRole("button", { name: "Neck" }),
    ).toBeVisible();
    await userEvent.click(document.body);
  },
});

// Each control hovered and focused.

/** The name of a muscle chosen, or not, in the panel. */
const namePill = async (canvas: Canvas, name: string) => {
  const muscles = await musclesIn(canvas);
  await userEvent.click(muscles.getByRole("button", { name: "Choose by name" }));
  return muscles.getByRole("button", { name });
};
export const NameHovered = meta.story({
  play: async ({ canvas }) => hoverForShot(await namePill(canvas, "Chest")),
});
export const NameFocused = meta.story({
  args: LOWER_BACK,
  play: async ({ canvas }) => focusByKeyboard(await namePill(canvas, "Lower back")),
});
export const RegionHovered = meta.story({
  play: async ({ canvas }) => {
    const chest = region(await musclesIn(canvas), "chest");
    await hoverForShot(chest);
  },
});
const sourceButton = async (canvas: Canvas, name: string) => {
  await findByMuscleFrom(canvas, "Upper body superset");
  return (await panelOf(canvas)).findByRole("button", { name });
};
export const WorkTheseHovered = meta.story({
  args: FROM_A_ROUTINE,
  play: async ({ canvas }) => hoverForShot(await sourceButton(canvas, "Work these")),
});
export const WorkTheseFocused = meta.story({
  args: FROM_A_ROUTINE,
  play: async ({ canvas }) => focusByKeyboard(await sourceButton(canvas, "Work these")),
});
export const StopShowingFocused = meta.story({
  args: FROM_A_ROUTINE,
  play: async ({ canvas }) =>
    focusByKeyboard(await sourceButton(canvas, "Stop showing these muscles")),
});
