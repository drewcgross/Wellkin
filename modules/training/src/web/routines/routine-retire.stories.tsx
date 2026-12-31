import { expect, userEvent, waitFor } from "storybook/test";
import { z } from "zod";
import preview from "../../../../../.storybook/preview.tsx";
import { at, listOf, openSheet, panelOf, rows } from "./routine-filters.fixtures.tsx";
import {
  changed,
  DESKTOP,
  FRAME,
  fromList,
  idsOf,
  opened,
  pageOf,
  PHONE,
  RESTORE,
  RETIRE,
  RoutedRoutines,
  ROUTINES,
  routineNamed,
  routinesApi,
  WITH_RETIRED,
} from "./routines-page.fixtures.tsx";
import {
  body,
  button,
  expectFocusOn,
  failingOnce,
  retireFrom,
  SMALL_PHONE,
} from "./routine-actions.fixtures.ts";

// Retiring and restoring the user's own routine, and what a retired one still shows.

const MINE = "Pull day with notes";
const RETIRED = "Old push day";

const meta = preview.meta({
  title: "Training/Routines/Retire",
  component: RoutedRoutines,
  parameters: FRAME,
  globals: DESKTOP,
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(WITH_RETIRED));
  },
});

const NOTE = "Retired: it isn't listed with your routines. Restore it to bring it back.";
const ASKED = "?retired=1";
/** The user's retired routine, opened from the list with Show retired routines on. */
export const Retired = meta.story({
  parameters: { board: "17-retired" },
  args: { entries: [fromList(RETIRED, WITH_RETIRED, ASKED)] },
  play: async ({ canvas }) => {
    await opened(canvas, RETIRED);
    await expect(canvas.getByText(NOTE)).toBeVisible();
    await expect(canvas.getByText("10 of 27")).toBeVisible();
    await expect(button(canvas, "Make a copy")).toBeVisible();
    await expect(button(canvas, "Restore")).toBeVisible();
    await expect(canvas.queryByRole("link", { name: "Edit" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: "More actions" })).toBeNull();
  },
});
export const PhoneRetired = meta.story({
  ...Retired.input,
  parameters: { board: "20-phone-retired" },
  globals: PHONE,
});
export const SmallPhoneRetired = meta.story({
  ...Retired.input,
  parameters: {},
  globals: SMALL_PHONE,
});

/** Wellkin's own routine with an exercise that Wellkin retired. */
const CORE = routineNamed("Core basics");
const OF_RETIRED: typeof CORE = {
  full: {
    ...CORE.full,
    hasRetiredExercise: true,
    exercises: CORE.full.exercises.map((exercise) =>
      exercise.name === "Russian twist" ? { ...exercise, state: "retired" } : exercise,
    ),
  },
  summary: { ...CORE.summary, hasRetiredExercise: true },
};
const withCore = (core: typeof CORE) =>
  ROUTINES.map((routine) => (routine === CORE ? core : routine));
export const WellkinWithRetiredExercise = meta.story({
  parameters: { board: "22-wellkin-retired" },
  args: { entries: [fromList("Core basics")] },
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(withCore(OF_RETIRED)));
  },
  play: async ({ canvas }) => {
    await opened(canvas, "Core basics");
    await expect(
      canvas.getByText("Retired from the library. Make a copy to replace it."),
    ).toBeVisible();
    await expect(button(canvas, "Make a copy")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Restore" })).toBeNull();
    await expect(canvas.queryByRole("button", { name: "More actions" })).toBeNull();
    await expect(canvas.queryByRole("link", { name: "Edit" })).toBeNull();
  },
});
export const PhoneWellkinWithRetiredExercise = meta.story({
  ...WellkinWithRetiredExercise.input,
  parameters: { board: "25-phone-wellkin-retired" },
  globals: PHONE,
});

// One Wellkin retired still opens for whoever has it, who can't restore it.
export const RetiredByWellkin = meta.story({
  args: { entries: [pageOf("Core basics")] },
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(withCore(changed(CORE, { retiredAt: "2026-12-20T08:00:00.000Z" }))));
  },
  play: async ({ canvas }) => {
    await opened(canvas, "Core basics");
    await expect(
      canvas.getByText("Retired: Wellkin no longer offers this routine. You can keep using it."),
    ).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Restore" })).toBeNull();
    await userEvent.click(button(canvas, "Make a copy"));
    await opened(canvas, "Core basics (copy)");
    await expect(canvas.queryByText(/^Retired:/)).toBeNull();
  },
});

// Retired at once, on its own page; Undo puts it back. The keyboard keeps its place through both.
export const RetireThenUndo = meta.story({
  args: { entries: [fromList(MINE)] },
  play: async ({ canvas }) => {
    await opened(canvas, MINE);
    button(canvas, "More actions").focus();
    await userEvent.keyboard("{Enter}");
    await canvas.findByRole("menuitem", { name: "Retire" });
    await userEvent.keyboard("{Enter}");
    await expect(await body().findByText("Routine retired")).toBeVisible();
    await expect(await canvas.findByText(NOTE)).toBeVisible();
    await expectFocusOn(canvas, MINE);
    await userEvent.dblClick(await body().findByRole("button", { name: "Undo" }));
    await expect(await body().findByText("Routine restored")).toBeVisible();
    await waitFor(() => expect(canvas.queryByText(NOTE)).toBeNull());
    await expect(canvas.getByRole("link", { name: "Edit" })).toBeVisible();
    await expectFocusOn(canvas, MINE);
    await expect(body().queryByText(/changed/)).toBeNull();
  },
});

// It leaves the list, keeps its marks, and comes back where it was.
export const RetiredThenListed = meta.story({
  args: { entries: [fromList(MINE)] },
  play: async ({ canvas }) => {
    await retireFrom(canvas, MINE);
    await canvas.findByText(NOTE);
    await expect(canvas.getByText("Gym")).toBeVisible();
    await userEvent.click(canvas.getByRole("link", { name: "All routines" }));
    const list = await listOf(canvas);
    await expect(rows(list)).not.toContain(MINE);
    await expect(list.getByText("25 routines")).toBeVisible();
  },
});

export const Restored = meta.story({
  args: { entries: [fromList(RETIRED, WITH_RETIRED, ASKED)] },
  play: async ({ canvas }) => {
    await opened(canvas, RETIRED);
    await userEvent.dblClick(button(canvas, "Restore"));
    await expect(await body().findByText("Routine restored")).toBeVisible();
    await waitFor(() => expect(canvas.queryByText(NOTE)).toBeNull());
    await expectFocusOn(canvas, RETIRED);
    await expect(button(canvas, "More actions")).toBeVisible();
    await expect(body().queryByRole("button", { name: "Reload" })).toBeNull();
    await userEvent.click(canvas.getByRole("link", { name: "Back to results" }));
    const list = await listOf(canvas);
    await userEvent.click(list.getByRole("button", { name: "Remove Show retired routines" }));
    await expect(rows(list)).toContain(RETIRED);
  },
});

const UNFINISHED = "Full body, spring";
// Nothing on its page leads to the editor until it is restored.
export const RetiredUnfinished = meta.story({
  args: { entries: [pageOf(UNFINISHED)] },
  beforeEach: ({ msw }) => {
    const retiredAt = "2026-12-20T08:00:00.000Z";
    msw.use(...routinesApi([changed(routineNamed(UNFINISHED), { retiredAt })]));
  },
  play: async ({ canvas }) => {
    await opened(canvas, UNFINISHED);
    await expect(canvas.getByText(NOTE)).toBeVisible();
    await expect(canvas.queryByRole("link", { name: /^Replace|^Edit/ })).toBeNull();
    await userEvent.click(button(canvas, "Restore"));
    await expect(await canvas.findByRole("link", { name: "Edit" })).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Replace Dumbbell upright row" })).toBeVisible();
  },
});

const failingRetire = failingOnce(RETIRE, "internal");
export const RetireFails = meta.story({
  parameters: { board: "67-states" },
  args: { entries: [pageOf(MINE)] },
  beforeEach: ({ msw }) => {
    failingRetire.sent.length = 0;
    msw.use(failingRetire.handler);
  },
  play: async ({ canvas }) => {
    await retireFrom(canvas, MINE);
    await expect(await body().findByText("Couldn't retire this routine. Try again.")).toBeVisible();
    await expect(canvas.queryByText(NOTE)).toBeNull();
    await userEvent.click(await body().findByRole("button", { name: "Retry" }));
    await expect(await canvas.findByText(NOTE)).toBeVisible();
    await expectFocusOn(canvas, MINE);
  },
});
const failingRestore = failingOnce(RESTORE, "internal");
export const RestoreFails = meta.story({
  args: { entries: [pageOf(RETIRED)] },
  beforeEach: ({ msw }) => {
    failingRestore.sent.length = 0;
    msw.use(failingRestore.handler);
  },
  play: async ({ canvas }) => {
    await opened(canvas, RETIRED);
    await userEvent.click(button(canvas, "Restore"));
    await expect(
      await body().findByText("Couldn't restore this routine. Try again."),
    ).toBeVisible();
    await expect(canvas.getByText(NOTE)).toBeVisible();
    await userEvent.click(await body().findByRole("button", { name: "Retry" }));
    await waitFor(() => expect(canvas.queryByText(NOTE)).toBeNull());
  },
});

const versionSent = z.object({ expectedVersion: z.number() });
const conflicted = failingOnce(RETIRE, "conflict");
// Changed elsewhere since it was opened: Reload shows it as it is now, to be retired from there.
export const RetireAfterChange = meta.story({
  args: { entries: [pageOf(MINE)] },
  beforeEach: ({ msw }) => {
    conflicted.sent.length = 0;
    msw.use(...routinesApi([changed(routineNamed(MINE), { name: "Deadlifts", version: 7 })]));
    msw.use(conflicted.handler);
  },
  play: async ({ canvas }) => {
    await retireFrom(canvas, "Deadlifts");
    await userEvent.click(await body().findByRole("button", { name: "Reload" }));
    await retireFrom(canvas, "Deadlifts");
    await canvas.findByText(NOTE);
    await expect(versionSent.parse(conflicted.sent[1]).expectedVersion).toBe(7);
  },
});

const SHOW = "Show retired routines";
// Listed again only when asked for, by a filter like the rest: counted, kept and taken off.
export const ShowRetired = meta.story({
  args: at(""),
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(list.getByText("26 routines")).toBeVisible();
    await expect(rows(list)).not.toContain(RETIRED);
    const panel = await panelOf(canvas);
    await userEvent.click(panel.getByRole("checkbox", { name: SHOW }));
    await waitFor(() => expect(rows(list)).toContain(RETIRED));
    await expect(list.getByText("27 routines")).toBeVisible();
    await expect(list.getByRole("link", { name: RETIRED }).closest("li")).toHaveTextContent(
      "Yours · Retired",
    );
    await userEvent.type(list.getByRole("searchbox"), "push");
    await expect(rows(list)).toEqual([RETIRED]);
    await userEvent.click(list.getByRole("link", { name: RETIRED }));
    await opened(canvas, RETIRED);
    await expect(canvas.getByText("1 of 1")).toBeVisible();
    await userEvent.click(canvas.getByRole("link", { name: "Back to results" }));
    const again = await listOf(canvas);
    await userEvent.click(again.getByRole("button", { name: `Remove ${SHOW}` }));
    await waitFor(() => expect(rows(again)).toEqual([]));
  },
});
export const PhoneShowRetired = meta.story({
  args: at(""),
  globals: PHONE,
  play: async ({ canvas }) => {
    const sheet = await openSheet(canvas);
    await userEvent.click(sheet.getByRole("checkbox", { name: SHOW }));
    await expect(sheet.getByText("27 routines")).toBeVisible();
    await userEvent.click(sheet.getByRole("button", { name: "Clear filters" }));
    await expect(sheet.getByRole("checkbox", { name: SHOW })).not.toBeChecked();
    await userEvent.click(sheet.getByRole("checkbox", { name: SHOW }));
    await userEvent.click(sheet.getByRole("button", { name: "Show results" }));
    await expect(rows(await listOf(canvas))).toContain(RETIRED);
  },
});

const OLD_TAG = {
  id: "01963d40-0000-7000-8000-000000000309",
  name: "Old",
  routines: idsOf(RETIRED),
};
// A tag only a retired routine has is offered only while that routine can be listed.
export const RetiredTag = meta.story({
  args: at(""),
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi(WITH_RETIRED, "metric", undefined, { tags: [OLD_TAG] }));
  },
  play: async ({ canvas }) => {
    const panel = await panelOf(canvas);
    await expect(panel.queryByRole("button", { name: "Your tags" })).toBeNull();
    await userEvent.click(panel.getByRole("checkbox", { name: SHOW }));
    await expect(await panel.findByRole("button", { name: "Your tags" })).toBeVisible();
  },
});

// Whoever has retired every routine of theirs can still ask for them.
export const OnlyRetired = meta.story({
  args: at(ASKED),
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi([routineNamed(RETIRED)]));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(rows(list)).toEqual([RETIRED]);
    await userEvent.click(list.getByRole("button", { name: `Remove ${SHOW}` }));
    await waitFor(() => expect(rows(list)).toEqual([]));
    await expect((await panelOf(canvas)).getByRole("checkbox", { name: SHOW })).toBeVisible();
  },
});
