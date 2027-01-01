import { expect, userEvent } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import {
  type Canvas,
  DESKTOP,
  FRAME,
  PHONE,
  SMALL_PHONE,
} from "../../routines/routines-page.fixtures.tsx";
import { CatalogueAt } from "../system-routines.fixtures.tsx";
import { PREVIEWED } from "./group-previews.fixtures.ts";
import { editorOf, groupsApi, previewOf } from "./routine-groups.fixtures.tsx";
import { GROUP, ROUTINE } from "./story-groups.fixtures.ts";

// What a preview says of a routine's steps: its notes, sets and exercises, as its own page does.

const HOLDS_THEM = {
  ...GROUP.threeDayFullBody,
  routines: [PREVIEWED.withNotes, PREVIEWED.withRemoved],
};

const meta = preview.meta({
  title: "Training/Administration/Routine group editor/Preview steps",
  component: CatalogueAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: { at: editorOf(HOLDS_THEM), isUnderHeader: true },
  beforeEach: ({ msw }) =>
    msw.use(
      ...groupsApi({
        groups: [HOLDS_THEM],
        routines: [...Object.values(ROUTINE), ...Object.values(PREVIEWED)],
      }),
    ),
});

const heavyPulls = (canvas: Canvas) => previewOf(canvas, "Heavy pulls");

export const Notes = meta.story({
  play: async ({ canvas }) => {
    const shown = await heavyPulls(canvas);
    await expect(await shown.findByRole("heading", { name: "Note" })).toBeVisible();
    await expect(shown.getByText(/^Leave a day between this/)).toBeVisible();
    await expect(shown.getByText("Use a belt only on the heaviest set.")).toBeVisible();
    await expect(
      shown.getByText("Load the bar and set out the dumbbells before you start."),
    ).toBeVisible();
    // Nobody stated how long, so its note says what it is about.
    await expect(shown.getByText(/^Recovery between rounds/)).toHaveTextContent(
      "Recovery between rounds –",
    );
    await expect(shown.getByText("Until your breathing settles.")).toBeVisible();
    await expect(
      shown.getByText("Retired from the library. It stays here until you replace it."),
    ).toBeVisible();
  },
});
export const PhoneNotes = meta.story({ ...Notes.input, globals: PHONE });
// What each set aims at, and its note, as on the routine's page.
export const Sets = meta.story({
  play: async ({ canvas }) => {
    const shown = await heavyPulls(canvas);
    await userEvent.click(await shown.findByRole("button", { name: "View sets" }));
    await expect(shown.getByRole("rowheader", { name: "Warm-up 1" })).toBeVisible();
    await expect(shown.getByText("Reset your grip between repetitions.")).toBeVisible();
    const table = shown.getByRole("table").parentElement;
    await expect(table?.scrollWidth).toBe(table?.clientWidth);
    await expect(shown.getByRole("button", { name: "Hide sets" })).toHaveFocus();
  },
});
export const PhoneSets = meta.story({ ...Sets.input, globals: PHONE });
export const SmallPhoneSets = meta.story({ ...Sets.input, globals: SMALL_PHONE });
export const Removed = meta.story({
  play: async ({ canvas }) => {
    const shown = await previewOf(canvas, "Old circuit");
    await expect(await shown.findByText("Not ready to use yet")).toBeVisible();
    await expect(shown.getAllByText("Removed exercise")).toHaveLength(2);
  },
});
export const PhoneRemoved = meta.story({ ...Removed.input, globals: PHONE });
