import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { hoverForShot } from "../../../../../.storybook/shoot-hover.ts";
import {
  type Canvas,
  changed,
  DESKTOP,
  focusByKeyboard,
  FRAME,
  PHONE,
  RoutedRoutines,
  ROUTINES,
  routinesApi,
  SMALL_PHONE,
} from "./routines-page.fixtures.tsx";
import { FIVE, FULL_BODY, MANY, type StoryGroup } from "./story-groups.fixtures.ts";

// What a group's card, or its row on a narrow page, shows of routines that don't all fit, or don't
// say which muscles they work.

/** The routines of `groups` alone, for a list short enough to see the groups in a shot. */
const only = (...groups: StoryGroup[]) =>
  ROUTINES.filter(({ full }) => groups.some(({ names }) => names.includes(full.name)));

const meta = preview.meta({
  title: "Training/Routines/Group cards",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    // One of Wellkin's that only partly says what it works.
    const routines = only(MANY, FIVE, FULL_BODY).map((routine) =>
      routine.full.name === "Boxing and core" ? changed(routine, { origin: "system" }) : routine,
    );
    msw.use(...routinesApi(routines, undefined, undefined, { groups: [MANY, FIVE, FULL_BODY] }));
  },
});

const itemOf = async (canvas: Canvas, name: string) => {
  const link = await canvas.findByRole("link", { name });
  const item = link.closest("li");
  if (item === null) throw new Error(`${name} isn't listed`);
  return within(item);
};
const figuresIn = (item: Canvas) => item.queryAllByTestId("muscle-thumbnail");

const explains = (many: Canvas) => many.getByRole("button", { name: "Muscle information" });

const NOT_SPECIFIED =
  "Muscles not specified: First runs and Easy run. Some muscles not specified: Boxing and core.";
const MISSING = `${NOT_SPECIFIED} Unshaded muscles may still be worked.`;

/** Whether the explanation in `item` stands clear of its button, all of which still shows. */
const isClear = (item: Canvas) =>
  item.getByRole("tooltip").getBoundingClientRect().top >=
  explains(item).getBoundingClientRect().bottom;

export const Cards = meta.story({
  play: async ({ canvas }) => {
    const many = await itemOf(canvas, MANY.name);
    await expect(figuresIn(many)).toHaveLength(4);
    // After the figures, and after the names of the same routines.
    await expect(many.getByText("+4 more")).toBeVisible();
    await expect(
      many.getByText(
        /^First runs, Boxing and core, Hip and shoulder mobility, Easy run, \+4 more$/,
      ),
    ).toBeVisible();
    await expect(many.getByText(/^About 15.+50.+min each$/)).toBeVisible();

    // The fifth shows rather than "+1 more", and nothing is missing to explain.
    const five = await itemOf(canvas, FIVE.name);
    await expect(figuresIn(five)).toHaveLength(5);
    await expect(five.queryByText(/more$/)).toBeNull();
    await expect(five.queryByRole("button")).toBeNull();
  },
});
export const Rows = meta.story({
  globals: { viewport: { value: "w820" } },
  play: async ({ canvas }) => {
    const many = await itemOf(canvas, MANY.name);
    await expect(figuresIn(many)).toHaveLength(2);
    await expect(many.getByText("+6 more")).toBeVisible();
    await expect(many.getByText(/^First runs, .+, \+6 more$/)).toBeVisible();
    // The third shows rather than "+1 more".
    await expect(figuresIn(await itemOf(canvas, FULL_BODY.name))).toHaveLength(3);
  },
});
export const PhoneRows = meta.story({
  globals: PHONE,
  play: async ({ canvas }) => {
    await expect(figuresIn(await itemOf(canvas, MANY.name))).toHaveLength(2);
  },
});

export const Explained = meta.story({
  play: async ({ canvas }) => {
    const many = await itemOf(canvas, MANY.name);
    const button = explains(many);
    await expect(button).toHaveAccessibleDescription(`${MANY.name} ${MISSING}`);
    await userEvent.hover(button);
    await expect(many.getByRole("tooltip")).toHaveTextContent(MISSING);
    await expect(many.getByRole("tooltip")).toBeVisible();
  },
});
export const ExplanationFocused = meta.story({
  play: async ({ canvas }) => {
    const many = await itemOf(canvas, MANY.name);
    await focusByKeyboard(explains(many));
    await expect(many.getByRole("tooltip")).toBeVisible();
    await expect(isClear(many)).toBe(true);
  },
});
// After names that run past its width, it stays under its button, where the pointer can reach it.
export const ExplainedAfterLongNames = meta.story({
  globals: { viewport: { value: "w820" } },
  beforeEach: ({ msw }) => {
    const names = ["Upper body for runners", "Easy run", "Hip and shoulder mobility"];
    msw.use(
      ...routinesApi(only({ ...FULL_BODY, names }), undefined, undefined, {
        groups: [{ ...FULL_BODY, names }],
      }),
    );
  },
  play: async ({ canvas }) => {
    const item = await itemOf(canvas, FULL_BODY.name);
    await hoverForShot(explains(item));
    const button = explains(item).getBoundingClientRect();
    const said = item.getByRole("tooltip").getBoundingClientRect();
    await expect(said.left).toBeLessThanOrEqual(button.left);
    await expect(said.right).toBeGreaterThanOrEqual(button.right - 1);
    // The button is level with the names' first line; below it, down to what it says, stays open.
    const between = document.elementFromPoint(
      button.left + button.width / 2,
      (button.bottom + said.top) / 2,
    );
    await expect(item.getByRole("tooltip")).toContainElement(
      between instanceof HTMLElement ? between : null,
    );
  },
});
export const CardHovered = meta.story({
  play: async ({ canvas }) => {
    const link = await canvas.findByRole("link", { name: FULL_BODY.name });
    await hoverForShot(link);
    await expect(link).toBeVisible();
  },
});
// Only the button is pointed at: its card, which it doesn't open, isn't.
export const InformationHovered = meta.story({
  play: async ({ canvas }) => {
    const many = await itemOf(canvas, MANY.name);
    await hoverForShot(explains(many));
    await expect(await many.findByRole("tooltip")).toBeVisible();
  },
});
export const PhoneInformationHovered = meta.story({ ...InformationHovered.input, globals: PHONE });
// On the narrowest phone it wraps within the row, and says nothing of shading: no figure shows.
export const SmallPhoneExplained = meta.story({
  globals: SMALL_PHONE,
  play: async ({ canvas }) => {
    const many = await itemOf(canvas, MANY.name);
    await focusByKeyboard(explains(many));
    await expect(figuresIn(many)[0]).not.toBeVisible();
    await expect(many.getByRole("tooltip")).toHaveTextContent(NOT_SPECIFIED);
    await expect(many.getByRole("tooltip")).not.toHaveTextContent("Unshaded");
    await expect(isClear(many)).toBe(true);
    const { left, right } = many.getByRole("tooltip").getBoundingClientRect();
    await expect(left).toBeGreaterThanOrEqual(0);
    await expect(right).toBeLessThanOrEqual(window.innerWidth);
  },
});

export const ExplanationClosed = meta.story({
  play: async ({ canvas }) => {
    const many = await itemOf(canvas, MANY.name);
    const button = explains(many);
    const isShown = () => many.queryByRole("tooltip") !== null;

    // The pointer: shown while over it, and a click doesn't take it away.
    await userEvent.hover(button);
    await userEvent.click(button);
    await expect(isShown()).toBe(true);
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(isShown()).toBe(false));
    await userEvent.unhover(button);
    button.blur();

    // The keyboard: focus shows it, Escape puts it away without moving, and Enter brings it back.
    await focusByKeyboard(button);
    await waitFor(() => expect(isShown()).toBe(true));
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(isShown()).toBe(false));
    await expect(button).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(isShown()).toBe(true));
    button.blur();
    await waitFor(() => expect(isShown()).toBe(false));

    // A finger: a tap shows it, a second puts it away, and so does a tap elsewhere.
    const tap = async () => {
      await fireEvent.pointerDown(button, { pointerType: "touch" });
      button.focus();
      await fireEvent.click(button);
    };
    await tap();
    await waitFor(() => expect(isShown()).toBe(true));
    await tap();
    await waitFor(() => expect(isShown()).toBe(false));
    await tap();
    await waitFor(() => expect(isShown()).toBe(true));
    await fireEvent.pointerDown(document.body, { pointerType: "touch" });
    await waitFor(() => expect(isShown()).toBe(false));
    // The card itself never opened.
    await expect(canvas.getByRole("heading", { name: "Made to go together" })).toBeVisible();
  },
});
