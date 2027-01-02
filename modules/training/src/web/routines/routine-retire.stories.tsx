import { delay, http } from "msw";
import { expect, userEvent, waitFor } from "storybook/test";
import { z } from "zod";
import preview from "../../../../../.storybook/preview.tsx";
import { failure, ok } from "../exercises-page.fixtures.tsx";
import { at, listOf, openSheet, panelOf, rows } from "./routine-filters.fixtures.tsx";
import {
  changed,
  DESKTOP,
  FRAME,
  fromList,
  GET,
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
  SMALL_PHONE,
} from "./routines-page.fixtures.tsx";
import {
  body,
  button,
  expectFocusOn,
  failingOnce,
  losingReplies,
  retireFrom,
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
  globals: PHONE,
});

// One Wellkin retired still opens from the favourites of whoever has it, who can't restore it.
export const RetiredByWellkin = meta.story({
  beforeEach: ({ msw }) => {
    const routines = withCore(changed(CORE, { retiredAt: "2026-12-20T08:00:00.000Z" }));
    const marks = { favourites: idsOf("Core basics") };
    msw.use(...routinesApi(routines, "metric", undefined, marks));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(list.queryByRole("link", { name: "Core basics" })).toBeNull();
    await userEvent.click(list.getByRole("button", { name: "Favourites" }));
    const link = await list.findByRole("link", { name: "Core basics" });
    await expect(link.closest("li")).toHaveTextContent("Retired");
    await userEvent.click(link);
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

// Undone from the list, it is back there, and the keyboard goes on from the count above it.
export const UndoneFromList = meta.story({
  args: { entries: [fromList(MINE)] },
  play: async ({ canvas }) => {
    await retireFrom(canvas, MINE);
    await canvas.findByText(NOTE);
    canvas.getByRole("link", { name: "All routines" }).focus();
    await userEvent.keyboard("{Enter}");
    const list = await listOf(canvas);
    // The row it was opened from is gone, so the list itself has the focus.
    await waitFor(() => expect(canvas.getByRole("region", { name: "Routines" })).toHaveFocus());
    (await body().findByRole("button", { name: "Undo" })).focus();
    await userEvent.keyboard("{Enter}");
    await waitFor(() => expect(rows(list)).toContain(MINE));
    await waitFor(() => expect(body().queryByText("Routine retired")).toBeNull());
    await expect(document.activeElement).toHaveTextContent("26 routines");
    await expect(document.activeElement).not.toBe(document.body);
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
    for (const replace of canvas.getAllByRole("link", { name: "Replace" })) {
      await expect(replace).toBeVisible();
    }
  },
});

const versionSent = z.object({ expectedVersion: z.number() });
const failingRetire = failingOnce(RETIRE, "internal");
export const RetireFails = meta.story({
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
// Retired another way since, it takes the error with it; an old Retry never undoes or repeats that.
export const OldRetireRetry = meta.story({
  ...RetireFails.input,
  parameters: {},
  play: async ({ canvas }) => {
    await retireFrom(canvas, MINE);
    const retry = await body().findByRole("button", { name: "Retry" });
    await retireFrom(canvas, MINE);
    retry.click();
    await canvas.findByText(NOTE);
    retry.click();
    await waitFor(() => expect(body().queryByText(/^Couldn't retire/)).toBeNull());
    await expect(failingRetire.sent).toHaveLength(2);
    await expect(body().queryByRole("button", { name: "Reload" })).toBeNull();
  },
});
// Trying again takes the error away at once, not only when the try is answered.
export const RetiringAgain = meta.story({
  args: { entries: [pageOf(MINE)] },
  beforeEach: ({ msw }) => {
    let tries = 0;
    msw.use(
      http.post(RETIRE, async () => {
        tries += 1;
        if (tries > 1) await delay("infinite");
        return failure("internal", 500);
      }),
    );
  },
  play: async ({ canvas }) => {
    await retireFrom(canvas, MINE);
    await body().findByText(/^Couldn't retire/);
    await retireFrom(canvas, MINE);
    await waitFor(() => expect(body().queryByText(/^Couldn't retire/)).toBeNull());
    await expect(canvas.queryByText(NOTE)).toBeNull();
  },
});
// Edited since the try that failed: Retry retires it as it is now.
export const RetryAfterEdit = meta.story({
  args: { entries: [pageOf(MINE)] },
  beforeEach: ({ msw }) => {
    failingRetire.sent.length = 0;
    const edited = routinesApi([changed(routineNamed(MINE), { name: "Deadlifts", version: 7 })]);
    let reads = 0;
    msw.use(
      failingRetire.handler,
      http.post(GET, () => {
        reads += 1;
        return reads === 1 ? ok(routineNamed(MINE).full) : undefined;
      }),
      ...edited,
    );
  },
  play: async ({ canvas }) => {
    await retireFrom(canvas, MINE);
    await body().findByRole("button", { name: "Retry" });
    await userEvent.click(canvas.getByRole("link", { name: "All routines" }));
    await userEvent.click((await listOf(canvas)).getByRole("link", { name: "Deadlifts" }));
    await opened(canvas, "Deadlifts");
    await userEvent.click(body().getByRole("button", { name: "Retry" }));
    await expect(await canvas.findByText(NOTE)).toBeVisible();
    await expect(versionSent.parse(failingRetire.sent[1]).expectedVersion).toBe(7);
  },
});
// Restored on the page, the Undo beside it has nothing left to do.
export const RestoredBesideUndo = meta.story({
  args: { entries: [pageOf(MINE)] },
  play: async ({ canvas }) => {
    await retireFrom(canvas, MINE);
    await canvas.findByText(NOTE);
    const undo = await body().findByRole("button", { name: "Undo" });
    await userEvent.click(button(canvas, "Restore"));
    await expect(await body().findByText("Routine restored")).toBeVisible();
    undo.click();
    await waitFor(() => expect(body().queryByText("Routine retired")).toBeNull());
    await expect(canvas.queryByText(NOTE)).toBeNull();
    await expect(body().queryByRole("button", { name: "Reload" })).toBeNull();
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

// Retired though its reply was lost, it is retired: trying again isn't someone else's change.
export const RetireReplyLost = meta.story({
  args: { entries: [pageOf(MINE)] },
  play: async ({ canvas, msw }) => {
    const api = routinesApi(WITH_RETIRED);
    msw.use(losingReplies(RETIRE, api).handler, ...api);
    await retireFrom(canvas, MINE);
    await userEvent.click(await body().findByRole("button", { name: "Retry" }));
    await expect(await body().findByText("Routine retired")).toBeVisible();
    await expect(await canvas.findByText(NOTE)).toBeVisible();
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
export const AllRetired = meta.story({
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi([routineNamed(RETIRED)]));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(await list.findByText("All your routines are retired.")).toBeVisible();
    await expect(list.getByRole("button", { name: SHOW })).toBeVisible();
  },
});
export const PhoneAllRetired = meta.story({ ...AllRetired.input, globals: PHONE });
export const OnlyRetired = meta.story({
  args: at(ASKED),
  beforeEach: ({ msw }) => {
    msw.use(...routinesApi([routineNamed(RETIRED)]));
  },
  play: async ({ canvas }) => {
    const list = await listOf(canvas);
    await expect(rows(list)).toEqual([RETIRED]);
    await userEvent.click(list.getByRole("button", { name: `Remove ${SHOW}` }));
    await expect(await list.findByText("All your routines are retired.")).toBeVisible();
    await userEvent.click(list.getByRole("button", { name: "Yours" }));
    await expect(list.getByText("All your routines are retired.")).toBeVisible();
    await userEvent.click(list.getByRole("button", { name: SHOW }));
    await waitFor(() => expect(rows(list)).toEqual([RETIRED]));
    await expect(document.activeElement).toHaveTextContent("1 routine");
    await expect(document.activeElement).not.toBe(document.body);
    await userEvent.click(list.getByRole("button", { name: `Remove ${SHOW}` }));
    // Only what the user made is said to be retired, and nothing else is blamed on it.
    await userEvent.click(list.getByRole("button", { name: "Favourites" }));
    await expect(list.queryByText("All your routines are retired.")).toBeNull();
    await expect((await panelOf(canvas)).getByRole("checkbox", { name: SHOW })).toBeVisible();
  },
});
