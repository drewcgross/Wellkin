import { delay, http } from "msw";
import { expect, screen, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { hoverForShot } from "../../../../../../.storybook/shoot-hover.ts";
import { failure } from "../../exercises-page.fixtures.tsx";
import {
  type Canvas,
  DESKTOP,
  focusByKeyboard,
  FRAME,
  PHONE,
  SMALL_PHONE,
  type StoryRouter,
} from "../../routines/routines-page.fixtures.tsx";
import { ADMINISTRATION_ROUTINE_GROUPS_PATH } from "../paths.ts";
import { CatalogueAt } from "../system-routines.fixtures.tsx";
import { editorOf, groupsApi, LIST_GROUPS } from "./routine-groups.fixtures.tsx";
import { GROUP } from "./story-groups.fixtures.ts";

let router: StoryRouter | undefined;

const meta = preview.meta({
  title: "Training/Administration/Routine groups",
  component: CatalogueAt,
  parameters: FRAME,
  globals: DESKTOP,
  args: {
    at: ADMINISTRATION_ROUTINE_GROUPS_PATH,
    onRouter: (created) => {
      router = created;
    },
  },
  beforeEach: ({ msw }) => msw.use(...groupsApi()),
});

const TABLET = { viewport: { value: "w820" } } as const;

const rowOf = async (canvas: Canvas, name: string) => {
  const link = await canvas.findByRole("link", { name });
  const row = link.closest("tr, li");
  if (!(row instanceof HTMLElement)) throw new Error(`${name} isn't in a row`);
  return within(row);
};

/** Finds the paragraph that says all of `text`, in however many parts. */
const hasText = (text: string) => (_: string, element: Element | null) =>
  element?.tagName === "P" && element.textContent.replaceAll("\u00a0", " ") === text;

// Every group by name, the retired too: its level, all its routines, how long the ones users see
// take and what they work, and whether users see it, with why not or how much.
export const Main = meta.story({
  parameters: { board: "01-main" },
  play: async ({ canvas }) => {
    const table = within(await canvas.findByRole("table", { name: "Routine groups" }));
    await expect(
      table.getAllByRole("rowheader").map((cell) => within(cell).getByRole("link").textContent),
    ).toEqual([
      "Alongside running",
      "Barbell basics",
      "Full strength and conditioning rotation for experienced lifters",
      "Mixed conditioning",
      "Mobility",
      "Running routines",
      "Short on time",
      "Strength basics",
      "Three-day full body",
      "Upper and lower rotation",
      "Upper and lower split",
    ]);
    const says = async (name: string, ...texts: string[]) => {
      const row = await rowOf(canvas, name);
      for (const text of texts) {
        await expect(row.getByText(hasText(text))).toBeVisible();
      }
    };
    await says("Three-day full body", "Beginner · 3 routines · About 30 min each", "Visible");
    await says("Barbell basics", "No visible routines", "Hidden", "All routines are retired");
    await says("Mobility", "1 routine · About 15 min", "Requires at least 2 routines");
    await says("Upper and lower rotation", "Hidden", "1 routine not ready");
    await says("Strength basics", "2 of 3 routines visible · 1 retired");
    await says("Short on time", "Retired");
    await expect(canvas.getByRole("link", { name: "New group" })).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Routine groups" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  },
});
export const Phone = meta.story({
  parameters: { board: "02-phone" },
  globals: PHONE,
  play: async ({ canvas }) => {
    const row = await rowOf(canvas, "Three-day full body");
    await expect(row.getByText("Visible")).toBeVisible();
    await expect(canvas.queryByRole("table")).toBeNull();
  },
});
export const SmallPhone = meta.story({
  ...Phone.input,
  parameters: { board: "70-320" },
  globals: SMALL_PHONE,
});
export const Tablet = meta.story({
  parameters: { board: "67-820" },
  globals: TABLET,
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("table", { name: "Routine groups" })).toBeVisible();
  },
});

export const MuscleInformation = meta.story({
  parameters: { board: "03-tip" },
  play: async ({ canvas }) => {
    const row = await rowOf(canvas, "Running routines");
    await userEvent.click(row.getByRole("button", { name: "Muscle information" }));
    await expect(await screen.findByRole("tooltip")).toHaveTextContent(
      /Easy run.*Run and walk intervals/,
    );
  },
});
export const PhoneMuscleInformation = meta.story({
  ...MuscleInformation.input,
  parameters: { board: "04-phone-tip" },
  globals: PHONE,
});

// Beside the frame's navigation on the narrowest phone, two diagrams don't fit side by side, so
// there are none, and nothing is said of shading. A fact is kept whole on its line.
export const BesideTheRail = meta.story({
  globals: SMALL_PHONE,
  decorators: [
    (Story) => (
      <div className="pl-24">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvas }) => {
    const row = await rowOf(canvas, "Running routines");
    await expect(row.getAllByTestId("muscle-thumbnail")[0]).not.toBeVisible();
    const info = row.getByRole("button", { name: "Muscle information" });
    await expect(info).not.toHaveAccessibleDescription(/Unshaded/);
    await expect(document.documentElement.scrollWidth).toBe(window.innerWidth);
  },
});

const opensRow = (canvas: Canvas) => canvas.findByRole("link", { name: "Mobility" });
const explains = async (canvas: Canvas) =>
  (await rowOf(canvas, "Running routines")).getByRole("button", { name: "Muscle information" });
export const RowHovered = meta.story({
  play: async ({ canvas }) => {
    const link = await opensRow(canvas);
    await hoverForShot(link);
    await expect(link).toBeVisible();
  },
});
export const RowFocused = meta.story({
  play: async ({ canvas }) => focusByKeyboard(await opensRow(canvas)),
});
// Only the button is pointed at: its row, which it doesn't open, isn't.
export const InformationHovered = meta.story({
  play: async ({ canvas }) => {
    await hoverForShot(await explains(canvas));
    await expect(await canvas.findByRole("tooltip")).toBeVisible();
  },
});
export const PhoneInformationHovered = meta.story({ ...InformationHovered.input, globals: PHONE });

export const None = meta.story({
  parameters: { board: "05-none" },
  beforeEach: ({ msw }) => msw.use(...groupsApi({ groups: [] })),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("heading", { name: "No groups yet" })).toBeVisible();
    await expect(canvas.getByText(/at least 2 ready routines/)).toBeVisible();
    await expect(canvas.getByRole("link", { name: "New group" })).toBeVisible();
  },
});
export const PhoneNone = meta.story({
  ...None.input,
  parameters: { board: "06-phone-none" },
  globals: PHONE,
});

export const Loading = meta.story({
  parameters: { board: "07-loading" },
  beforeEach: ({ msw }) =>
    msw.use(
      http.post(LIST_GROUPS, async () => {
        await delay("infinite");
      }),
    ),
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("status", { name: "Loading" })).toBeVisible();
  },
});
export const PhoneLoading = meta.story({
  ...Loading.input,
  parameters: { board: "08-phone-loading" },
  globals: PHONE,
});

export const LoadFailed = meta.story({
  parameters: { board: "09-failed" },
  beforeEach: ({ msw }) => msw.use(http.post(LIST_GROUPS, () => failure("internal", 500))),
  play: async ({ canvas, msw }) => {
    const again = await canvas.findByRole("button", { name: "Try again" });
    msw.use(...groupsApi());
    await expect(again).toBeVisible();
  },
});
export const PhoneLoadFailed = meta.story({
  ...LoadFailed.input,
  parameters: { board: "10-phone-failed" },
  globals: PHONE,
});
export const LoadsAfterFailing = meta.story({
  ...LoadFailed.input,
  parameters: {},
  play: async (context) => {
    await LoadFailed.input.play?.(context);
    await userEvent.click(context.canvas.getByRole("button", { name: "Try again" }));
    await expect(await context.canvas.findByRole("link", { name: "Mobility" })).toBeVisible();
  },
});

// Coming back from a group puts the list back, with focus on the group that was opened.
export const ComesBackToTheGroup = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("link", { name: "Upper and lower split" }));
    await waitFor(() =>
      expect(router?.state.location.pathname).toBe(editorOf(GROUP.upperAndLowerSplit)),
    );
    await userEvent.click(await canvas.findByRole("link", { name: "Routine groups" }));
    await waitFor(() =>
      expect(canvas.getByRole("link", { name: "Upper and lower split" })).toHaveFocus(),
    );
  },
});
