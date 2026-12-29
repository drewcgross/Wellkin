/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295 Routine editor, build). Throwaway: never merged.
// The routine editor as the approved boards draw it (docs/reference/routine-editor/), inside the
// real app frame: one story per board, named after it, at the board's width. Routines are in
// memory: Save keeps a change until the story reloads.
import { ClockProvider } from "@wellkin/core/web";
import {
  RoutineEditorPrototype,
  type RoutineEditorPrototypeProps,
  RoutineTimesPrototype,
  routineEditorFixtures as F,
} from "@wellkin/training/web";
import { useState } from "react";
import { createMemoryRouter, type RouteObject } from "react-router";
import { expect, userEvent, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { storyClock } from "../../../../../.storybook/story-clock.ts";
import { AppFrame } from "../../frame/app-frame.tsx";
import { frameHandlers, RoutedApp } from "../../frame/app-frame.fixtures.tsx";

type Board = RoutineEditorPrototypeProps & { seriesDestination?: boolean };
type Ui = NonNullable<RoutineEditorPrototypeProps["ui"]>;

// The Undo board's series has three exercises, so it reads "Series" ("Series label over the Undo
// board"), and the message names it as it reads.
const moved = "Barbell back squat moved into #1 - Series. Its 2 warm-up sets were removed.";
/** Board 35's long message, as drawn: two lines on a phone. */
const movedLong = "Barbell back squat moved into #1 - Superset. Its 2 warm-up sets were removed.";
const dirty: Ui = { dirty: true };

/** Board 48: the main routine just after Push-up, and the rest before it, were removed. */
function withoutPushUp(r: ReturnType<typeof F.main>) {
  const at = r.steps.findIndex((s) => s.kind === "exercise" && s.exercise.id === "push-up");
  const from = r.steps[at - 1]?.kind === "rest" ? at - 1 : at;
  return { ...r, steps: r.steps.filter((_, i) => i < from || i > at) };
}

/** Each board: its routine and the state it is drawn in. */
const BOARDS = {
  main: () => ({
    routine: F.main(),
    ui: { ...dirty, library: true, open: ["back-squat"] },
    seriesDestination: true,
  }),
  reorder: () => ({ routine: F.reorder(), ui: { ...dirty, highlight: "push-up" } }),
  moveInto: () => ({ routine: F.moveInto(), ui: { ...dirty, moveInto: "push-up" } }),
  moveOut: () => ({ routine: F.moveInto(), ui: dirty }),
  undoMoved: () => ({ routine: F.undo(), ui: { ...dirty, undo: moved } }),
  undoRemoved: () => ({
    routine: withoutPushUp(F.main()),
    ui: { ...dirty, undo: "Push-up removed" },
  }),
  undoLong: () => ({ routine: withoutPushUp(F.main()), ui: { ...dirty, undo: movedLong } }),
  saveBar: () => ({ routine: F.saveBar(), ui: { ...dirty, save: "saving" as const } }),
  saveBarClean: () => ({ routine: F.saveBar(), ui: {} }),
  saveBarSaved: () => ({ routine: F.saveBar(), ui: { save: "saved" as const } }),
  saveBarFailed: () => ({ routine: F.saveBar(), ui: { ...dirty, save: "failed" as const } }),
  saveBarConflict: () => ({ routine: F.saveBar(), ui: { ...dirty, save: "conflict" as const } }),
  intervals: () => ({ routine: F.intervals(), ui: dirty }),
  byRound: () => ({ routine: F.byRound(), ui: dirty }),
  supersetCircuit: () => ({ routine: F.supersetCircuit(), ui: dirty }),
  mobility: () => ({ routine: F.mobility(), ui: dirty }),
  hike: () => ({ routine: F.hike(), ui: dirty }),
  targetSwim: () => ({ routine: F.targetSwim(), ui: { ...dirty, open: ["swim"] } }),
  imperial: () => ({ routine: F.imperial(), ui: dirty, units: "imperial" as const }),
  longNames: () => ({ routine: F.longNames(), ui: { ...dirty, open: ["long-press"] } }),
  empty: () => ({ routine: F.empty(), ui: { ...dirty, library: true, isNew: true } }),
  emptyPhone: () => ({ routine: F.empty(), ui: { ...dirty, isNew: true } }),
  incomplete: () => ({ routine: F.incomplete(), ui: dirty }),
  invalid: () => ({
    routine: F.invalid(),
    ui: { ...dirty, savedName: "Upper body superset" },
  }),
  retiredUpdated: () => ({ routine: F.retiredUpdated(), ui: dirty }),
  strength: () => ({
    routine: F.main(),
    ui: { ...dirty, open: ["back-squat"] },
    seriesDestination: true,
  }),
  library: () => ({ routine: F.main(), ui: { ...dirty, library: true }, seriesDestination: true }),
  libraryFilters: () => ({
    routine: F.main(),
    ui: {
      ...dirty,
      library: true,
      libraryUi: { filtersOpen: true, activity: ["strength"], equipment: ["Barbell"] },
    },
  }),
  libraryFiltersSheet: () => ({
    routine: F.main(),
    ui: {
      ...dirty,
      library: true,
      filtersSheet: true,
      libraryUi: { activity: ["strength"], equipment: ["Barbell"] },
    },
  }),
  libraryNoMatch: () => ({
    routine: F.main(),
    ui: {
      ...dirty,
      library: true,
      libraryUi: { query: "zercher", activity: ["strength"], equipment: ["Barbell"] },
    },
  }),
  // Board 21 adds to the end of the routine: no destination, no pill.
  libraryPreview: () => ({
    routine: F.main(),
    ui: { ...dirty, library: true, libraryUi: { preview: "back-extension" } },
  }),
  // Board 22 adds to the series: its destination reads "#1 - Superset".
  libraryPreviewSeries: () => ({
    routine: F.main(),
    ui: { ...dirty, library: true, libraryUi: { preview: "back-extension" } },
    seriesDestination: true,
  }),
  // Board 49 draws the series behind the dialog still marked Adding here.
  discard: () => ({ routine: F.main(), ui: { ...dirty, discard: true }, seriesDestination: true }),
} satisfies Record<string, () => Board>;
type BoardName = keyof typeof BOARDS;

function BoardPage({ board }: { board: BoardName }) {
  const [props] = useState(() => {
    const b: Board = BOARDS[board]();
    if (b.seriesDestination) {
      const first = b.routine.steps.find((s) => s.kind === "series");
      if (first) b.ui = { ...b.ui, destination: { kind: "series", id: first.id } };
    }
    return b;
  });
  return <RoutineEditorPrototype {...props} />;
}

function prototypeRoutes(board: BoardName): RouteObject[] {
  return [
    {
      Component: AppFrame,
      children: [{ path: "/training/routines/r1/edit", element: <BoardPage board={board} /> }],
    },
  ];
}

function PrototypeApp({ board }: { board: BoardName }) {
  const path = "/training/routines/r1/edit";
  return (
    <ClockProvider clock={storyClock}>
      <RoutedApp
        path={path}
        router={createMemoryRouter(prototypeRoutes(board), { initialEntries: [path] })}
      />
    </ClockProvider>
  );
}

function atWidth(width: number, height: number) {
  const name = `w${width}`;
  return {
    parameters: {
      viewport: {
        options: {
          [name]: { name: `${width}px`, styles: { width: `${width}px`, height: `${height}px` } },
        },
      },
    },
    globals: { viewport: { value: name } },
  };
}
const W1440 = atWidth(1440, 900);
const W1024 = atWidth(1024, 768);
const W390 = atWidth(390, 844);
const W320 = atWidth(320, 700);

const meta = preview.meta({
  title: "Prototype/Routine Editor Build",
  component: PrototypeApp,
  parameters: {
    layout: "fullscreen",
    // Core's Breadcrumb fails link-in-text-block when the routine's name is shorter than
    // "Edit routine" (Leg day, Hill sprints): raised as a core issue, not the editor's.
    a11y: { test: "error", config: { rules: [{ id: "link-in-text-block", enabled: false }] } },
  },
  args: { board: "main" },
  beforeEach: ({ msw }) => {
    msw.use(...frameHandlers());
  },
});

const at = (board: BoardName, width: ReturnType<typeof atWidth>) => ({ args: { board }, ...width });
const ready = (canvas: { findByRole: (...a: never[]) => Promise<HTMLElement> }) =>
  (canvas.findByRole as (r: string, o: object, w: object) => Promise<HTMLElement>)(
    "heading",
    { name: "Steps" },
    { timeout: 10_000 },
  );

/**
 * Opens a menu from the keyboard, as a highlighted item needs, and moves down to `item`.
 */
const highlight =
  (name: string | RegExp, item: string) =>
  async ({ canvas }: { canvas: ReturnType<typeof within> }) => {
    await ready(canvas as never);
    (await canvas.findByRole("button", { name })).focus();
    await userEvent.keyboard("{Enter}");
    const menu = await within(document.body).findByRole("menu");
    const target = within(menu).getByRole("menuitem", { name: item });
    for (let i = 0; i < 12 && document.activeElement !== target; i++)
      await userEvent.keyboard("{ArrowDown}");
    await expect(target).toHaveFocus();
  };

export const Main = meta.story(at("main", W1440));
export const Laptop = meta.story(at("main", W1440));
export const Strength390 = meta.story(at("strength", W390));
export const Strength320 = meta.story(at("strength", W320));
export const Tablet = meta.story(at("strength", W1024));
export const TabletLibrary = meta.story(at("library", W1024));
// Boards 26 and 27: Push-up's menu open, Move up highlighted.
export const Reorder = meta.story({
  ...at("reorder", W1440),
  play: highlight("Actions for Push-up", "Move up"),
});
export const Reorder390 = meta.story({
  ...at("reorder", W390),
  play: highlight("Actions for Push-up", "Move up"),
});
export const MoveInto = meta.story(at("moveInto", W1440));
export const MoveInto390 = meta.story(at("moveInto", W390));
export const MoveOut = meta.story({
  ...at("moveOut", W1440),
  play: highlight("Actions for Barbell bent-over row", "Move out of series"),
});
export const MoveOut390 = meta.story({
  ...at("moveOut", W390),
  play: highlight("Actions for Barbell bent-over row", "Move out of series"),
});
export const Undo = meta.story(at("undoMoved", W1440));
export const Undo390 = meta.story(at("undoRemoved", W390));
/** Board 35's long Undo message, two lines on a phone with Undo still in view. */
export const UndoLong390 = meta.story(at("undoLong", W390));
export const SaveBar = meta.story(at("saveBar", W1440));
export const SaveBar390 = meta.story(at("saveBar", W390));
// Boards 34 and 35: the save bar's other states.
export const SaveBarClean = meta.story(at("saveBarClean", W1440));
export const SaveBarClean390 = meta.story(at("saveBarClean", W390));
export const SaveBarSaved = meta.story(at("saveBarSaved", W1440));
export const SaveBarSaved390 = meta.story(at("saveBarSaved", W390));
export const SaveBarFailed = meta.story(at("saveBarFailed", W1440));
export const SaveBarFailed390 = meta.story(at("saveBarFailed", W390));
export const SaveBarConflict = meta.story(at("saveBarConflict", W1440));
export const SaveBarConflict390 = meta.story(at("saveBarConflict", W390));
export const Intervals = meta.story(at("intervals", W1440));
export const Intervals390 = meta.story(at("intervals", W390));
const editRounds = async ({ canvas }: { canvas: ReturnType<typeof within> }) => {
  await ready(canvas as never);
  const member = (await canvas.findByRole("heading", { name: "Dumbbell shoulder press" })).closest(
    "li",
  )!;
  await userEvent.click(within(member as HTMLElement).getByRole("button", { name: "Edit rounds" }));
};
export const ByRound = meta.story({ ...at("byRound", W1440), play: editRounds });
export const ByRound390 = meta.story({ ...at("byRound", W390), play: editRounds });
export const SupersetCircuit = meta.story(at("supersetCircuit", W1440));
export const SupersetCircuit390 = meta.story(at("supersetCircuit", W390));
export const Mobility = meta.story(at("mobility", W1440));
export const Mobility390 = meta.story(at("mobility", W390));
export const Hike = meta.story(at("hike", W1440));
export const Hike390 = meta.story(at("hike", W390));
// Boards 43 and 44: Rowing's menu open, Go by distance highlighted, the swim set table open.
export const TargetSwim = meta.story({
  ...at("targetSwim", W1440),
  play: highlight("Actions for Rowing", "Go by distance"),
});
export const TargetSwim390 = meta.story({
  ...at("targetSwim", W390),
  play: highlight("Actions for Rowing", "Go by distance"),
});
export const Imperial = meta.story(at("imperial", W1440));
export const Imperial390 = meta.story(at("imperial", W390));
export const LongNames = meta.story(at("longNames", W1440));
export const LongNames390 = meta.story(at("longNames", W390));
export const Empty = meta.story(at("empty", W1440));
export const Empty390 = meta.story(at("emptyPhone", W390));
export const Incomplete = meta.story(at("incomplete", W1440));
export const Incomplete390 = meta.story(at("incomplete", W390));
export const Invalid = meta.story(at("invalid", W1440));
export const Invalid390 = meta.story(at("invalid", W390));
export const RetiredUpdated = meta.story(at("retiredUpdated", W1440));
export const RetiredUpdated390 = meta.story(at("retiredUpdated", W390));
export const Library390 = meta.story(at("library", W390));
export const LibraryFilters = meta.story(at("libraryFilters", W1440));
export const LibraryFilters390 = meta.story(at("libraryFiltersSheet", W390));
export const LibraryNoMatch = meta.story(at("libraryNoMatch", W1440));
export const LibraryNoMatch390 = meta.story(at("libraryNoMatch", W390));
export const LibraryPreview = meta.story(at("libraryPreview", W1440));
export const LibraryPreview390 = meta.story(at("libraryPreviewSeries", W390));
export const DiscardConfirm390 = meta.story(at("discard", W390));
/**
 * Board 37: the save bar pinned at the foot of a phone screen, the page at its top. The editor
 * scrolls inside its own area, so nothing scrolls the document: the top bar stays and nothing
 * shows under the save bar.
 */
export const PhonePinned390 = meta.story({
  ...at("strength", W390),
  play: async ({ canvas }) => {
    await ready(canvas as never);
    await expect(document.scrollingElement?.scrollTop ?? 0).toBe(0);
  },
});

/** Board 50: each kind of time in the three field looks, empty and invalid included. */
export const Times = meta.story({
  ...W1440,
  render: () => (
    <ClockProvider clock={storyClock}>
      <RoutineTimesPrototype />
    </ClockProvider>
  ),
});
