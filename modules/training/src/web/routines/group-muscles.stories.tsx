import { expect, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import {
  type Canvas,
  DESKTOP,
  FRAME,
  groupPageOf,
  RoutedRoutines,
  ROUTINES,
  routinesApi,
  SMALL_PHONE,
} from "./routines-page.fixtures.tsx";
import type { RoutineSummary } from "./routines-query.ts";
import { FULL_BODY } from "./story-groups.fixtures.ts";

// The muscles a group works, for routines that say little about theirs.

const NOTHING: RoutineSummary["muscles"] = {
  stretches: false,
  primary: [],
  primarySets: [],
  secondary: [],
  unspecified: [],
  uncounted: [],
};

/** The routines, each of `FULL_BODY` with its muscles in `muscles`, in the group's order. */
const routinesWith = (muscles: readonly Partial<RoutineSummary["muscles"]>[]) =>
  ROUTINES.map(({ full, summary }) => {
    const given = muscles[FULL_BODY.names.indexOf(summary.name)];
    return {
      full,
      summary: given === undefined ? summary : { ...summary, muscles: { ...NOTHING, ...given } },
    };
  });

const stretch = (...ids: string[]) => ({
  stretches: true,
  primary: ids.map((id) => ({ id, sets: 2 })),
});

const meta = preview.meta({
  title: "Training/Routines/Group muscles",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  args: { entries: [groupPageOf(FULL_BODY)] },
});

const groupIn = async (canvas: Canvas) =>
  within(await canvas.findByRole("article", { name: FULL_BODY.name }));

// Stretching has no working sets to count.
export const Mobility = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...routinesApi(
        routinesWith([
          stretch("hip-flexors", "glutes"),
          stretch("hamstrings"),
          stretch("shoulders", "chest"),
        ]),
      ),
    );
  },
  play: async ({ canvas }) => {
    const group = await groupIn(canvas);
    await expect(group.getByRole("heading", { name: "Muscles stretched" })).toBeVisible();
    await expect(group.getByText("Hamstrings", { selector: "li span" })).toBeVisible();
    await expect(group.queryByText(/\d sets?$/)).toBeNull();
  },
});
// Warming a muscle up is no set to count, but it is still worked.
const listedUnder = (group: Canvas, heading: string) =>
  [...(group.getByRole("heading", { name: heading }).nextElementSibling?.children ?? [])].map(
    (row) => row.textContent,
  );
const warmUp = (...ids: string[]) => ({ primary: ids.map((id) => ({ id, sets: 0 })) });
export const SomeOnlyWarmedUp = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...routinesApi(
        routinesWith([
          { primary: [{ id: "chest", sets: 3 }], secondary: ["calves"] },
          warmUp("calves"),
          { primary: [{ id: "glutes", sets: 2 }] },
        ]),
      ),
    );
  },
  play: async ({ canvas }) => {
    const group = await groupIn(canvas);
    await expect(listedUnder(group, "Primary muscles, working sets in total")).toEqual([
      "Chest3 sets",
      "Glutes2 sets",
      "Calves",
    ]);
  },
});
export const OnlyWarmedUp = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...routinesApi(
        routinesWith([warmUp("chest"), { ...warmUp("calves"), secondary: ["glutes"] }, {}]),
      ),
    );
  },
  play: async ({ canvas }) => {
    const group = await groupIn(canvas);
    await expect(listedUnder(group, "Primary muscles")).toEqual(["Calves", "Chest"]);
  },
});
// The figure shades them; there are no primary muscles to list.
export const OnlySecondary = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(
      ...routinesApi(
        routinesWith([
          { secondary: ["glutes", "hamstrings"] },
          { secondary: ["chest"] },
          { secondary: ["shoulders", "triceps"] },
        ]),
      ),
    );
  },
  play: async ({ canvas }) => {
    const group = await groupIn(canvas);
    await expect(group.getAllByTestId("muscle-figure")).toHaveLength(2);
    await expect(group.queryByText("Primary muscles, working sets in total")).toBeNull();
    await expect(group.queryByText("Muscles not specified")).toBeNull();
  },
});
export const NotSpecified = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(routinesWith([{}, {}, {}])));
  },
  play: async ({ canvas }) => {
    const group = await groupIn(canvas);
    // For the group, and on each routine's row.
    await expect(group.getAllByText("Muscles not specified")).toHaveLength(4);
    await expect(group.queryAllByTestId("muscle-figure")).toHaveLength(0);
  },
});

// Beside the app's navigation rail, the narrowest page there is: every muscle's name stays whole.
export const BesideTheRail = meta.story({
  globals: SMALL_PHONE,
  decorators: [
    (Story) => (
      <div className="pl-24">
        <Story />
      </div>
    ),
  ],
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi());
  },
  play: async ({ canvas }) => {
    const group = await groupIn(canvas);
    for (const name of ["Quadriceps", "Hamstrings", "Abdominals"]) {
      const text = document.createRange();
      text.selectNodeContents(group.getByText(name, { selector: "li span" }));
      await expect(text.getClientRects()).toHaveLength(1);
    }
  },
});
