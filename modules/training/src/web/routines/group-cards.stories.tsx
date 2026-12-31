import { expect, fireEvent, userEvent, waitFor, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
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
import { FIVE, FULL_BODY, MANY } from "./story-groups.fixtures.ts";

// What a group's card, or its row on a narrow page, shows of routines that don't all fit, or don't
// say which muscles they work.

const meta = preview.meta({
  title: "Training/Routines/Group cards",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    // One of Wellkin's that only partly says what it works.
    const routines = ROUTINES.map((routine) =>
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

const MISSING =
  "Muscles not specified: First runs and Easy run. Some muscles not specified: Boxing and core. Unshaded muscles may still be worked.";

export const Cards = meta.story({
  play: async ({ canvas }) => {
    const many = await itemOf(canvas, MANY.name);
    await expect(figuresIn(many)).toHaveLength(4);
    // After the figures, and after the names of the same routines.
    await expect(many.getAllByText("+4 more")).toHaveLength(2);
    await expect(
      many.getByText(/^First runs, Boxing and core, Hip and shoulder mobility, Easy run/),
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
    await expect(many.getAllByText("+6 more")).toHaveLength(2);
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

const explains = (many: Canvas) => many.getByRole("button", { name: "Muscle information" });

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
// On the narrowest phone it wraps within the row.
export const SmallPhoneExplained = meta.story({
  globals: SMALL_PHONE,
  play: async ({ canvas }) => {
    const many = await itemOf(canvas, MANY.name);
    await userEvent.click(explains(many));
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
