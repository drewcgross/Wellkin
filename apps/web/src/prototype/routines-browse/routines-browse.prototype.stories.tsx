/* oxlint-disable -- PROTOTYPE (#296): throwaway, never merged. */
// PROTOTYPE (#296 Routines browse and detail composition). Throwaway: never merged.
// The approved option E built as drawn inside the real app frame, one story per board in
// docs/reference/routines-browse/approved/. Each story starts the page in its board's state and
// claims the board; its play ends by asserting that state. Run `pnpm storybook` and open
// Prototype/Routines Browse; the toolbar viewport has the boards' widths. Everything is in
// memory: favourites, copies and retiring last until the story reloads.
import { ClockProvider, type ModuleTab, ModuleHeader } from "@wellkin/core/web";
import { createMemoryRouter, Outlet, type RouteObject } from "react-router";
import { expect, userEvent } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { storyClock } from "../../../../../.storybook/story-clock.ts";
import { AppFrame } from "../../frame/app-frame.tsx";
import { frameHandlers, RoutedApp } from "../../frame/app-frame.fixtures.tsx";
import { routes } from "../../routes.tsx";
import { R } from "./model.ts";
import { type Init, RoutinesPage } from "./page.tsx";
import { PrototypeText, t } from "./text.tsx";

const TABS: readonly ModuleTab[] = [
  { to: "/training/exercises", label: t("Exercises") },
  { to: "/training/routines", label: t("Routines") },
  { to: "/training/equipment", label: t("Your equipment") },
];

function TrainingRoot() {
  return (
    <PrototypeText>
      <div className="flex flex-col gap-4 sm:gap-6">
        <ModuleHeader title={t("Training")} tabs={TABS} />
        <Outlet />
      </div>
    </PrototypeText>
  );
}

const StandIn = ({ what }: { what: string }) => (
  <p className="text-text-muted">{what} isn't part of this prototype.</p>
);

function prototypeRoutes(init: Init): RouteObject[] {
  const pages = routes.flatMap((frame) => frame.children ?? []);
  return [
    {
      Component: AppFrame,
      children: [
        {
          path: "/training",
          element: <TrainingRoot />,
          children: [
            { path: "routines", element: <RoutinesPage init={init} /> },
            { path: "exercises/*", element: <StandIn what="The Exercise Library" /> },
            { path: "equipment", element: <StandIn what="Your equipment" /> },
          ],
        },
        ...pages,
      ],
    },
  ];
}

function PrototypeApp({ path, init }: { path: string; init: Init }) {
  return (
    <ClockProvider clock={storyClock}>
      <RoutedApp
        path={path}
        router={createMemoryRouter(prototypeRoutes(init), { initialEntries: [path] })}
      />
    </ClockProvider>
  );
}

const size = (width: number, height = 1000) => ({
  name: `${width}`,
  styles: { width: `${width}px`, height: `${height}px` },
});

const meta = preview.meta({
  title: "Prototype/Routines Browse",
  component: PrototypeApp,
  parameters: {
    layout: "fullscreen",
    viewport: {
      options: {
        w320: size(320, 700),
        w390: size(390, 844),
        w820: size(820, 1180),
        w1440: size(1440, 900),
        w1920: size(1920, 1080),
      },
    },
  },
  args: { path: "/training/routines", init: {} },
  beforeEach: ({ msw }) => {
    msw.use(...frameHandlers());
  },
});

// ---------- what each play asserts

// oxlint-disable-next-line typescript/no-explicit-any -- Storybook's canvas
type Canvas = any;
type Check = (canvas: Canvas) => Promise<void>;
const WAIT = { timeout: 10_000 };
const nameOf = (id: string) => (R.find((q: { id: string }) => q.id === id)?.name ?? id) as string;

const heading =
  (name: string | RegExp): Check =>
  async (canvas) => {
    await expect(await canvas.findByRole("heading", { level: 2, name }, WAIT)).toBeVisible();
  };
const opened = (id: string) => heading(nameOf(id));
const button =
  (name: string | RegExp, attr?: [string, string]): Check =>
  async (canvas) => {
    const el = await canvas.findByRole("button", { name }, WAIT);
    await expect(el).toBeVisible();
    if (attr) await expect(el).toHaveAttribute(attr[0], attr[1]);
  };
const count =
  (text: RegExp): Check =>
  async (canvas) => {
    await expect(await canvas.findByText(text, {}, WAIT)).toBeVisible();
  };
const dialog =
  (name: string): Check =>
  async (canvas) => {
    await expect(await canvas.findByRole("dialog", { name }, WAIT)).toBeVisible();
  };
const both =
  (...checks: Check[]): Check =>
  async (canvas) => {
    for (const check of checks) await check(canvas);
  };
const sets = button(/^Hide sets for/, ["aria-expanded", "true"]);
const results = count(/^\d+ routines?/);

const VIEW = {
  320: { globals: { viewport: { value: "w320" } } },
  390: { globals: { viewport: { value: "w390" } } },
  820: { globals: { viewport: { value: "w820" } } },
  1440: { globals: { viewport: { value: "w1440" } } },
  1920: { globals: { viewport: { value: "w1920" } } },
} as const;

const board = (claim: { board: string }, init: Init, width: keyof typeof VIEW, check: Check) => ({
  args: { init },
  parameters: claim,
  ...VIEW[width],
  play: async ({ canvas }: { canvas: Canvas }) => {
    await check(canvas);
  },
});

// ---------- 01–14: routines of each kind, open

export const Open = meta.story(board({ board: "01-open" }, { open: "u" }, 1440, opened("u")));
export const OpenSets = meta.story(
  board({ board: "02-open-sets" }, { open: "u", seto: { u2: true } }, 1440, sets),
);
export const FromResults = meta.story(
  board({ board: "03-from-results" }, { open: "d", work: ["lower-back"] }, 1440, opened("d")),
);
export const PhoneOpen = meta.story(
  board({ board: "04-phone-open" }, { open: "u" }, 390, opened("u")),
);
export const PhoneSets = meta.story(
  board({ board: "05-phone-sets" }, { open: "u", seto: { u2: true } }, 390, sets),
);
export const PhoneFromResults = meta.story(
  board({ board: "06-phone-from-results" }, { open: "d", work: ["lower-back"] }, 390, opened("d")),
);
export const Intervals = meta.story(
  board({ board: "07-intervals" }, { open: "rw" }, 1440, opened("rw")),
);
export const Mobility = meta.story(
  board({ board: "08-mobility" }, { open: "m" }, 1440, opened("m")),
);
export const Mixed = meta.story(board({ board: "09-mixed" }, { open: "mx" }, 1440, opened("mx")));
export const Hike = meta.story(board({ board: "10-hike" }, { open: "h" }, 1440, opened("h")));
export const PhoneIntervals = meta.story(
  board({ board: "11-phone-intervals" }, { open: "rw" }, 390, opened("rw")),
);
export const PhoneMobility = meta.story(
  board({ board: "12-phone-mobility" }, { open: "m" }, 390, opened("m")),
);
export const PhoneMixed = meta.story(
  board({ board: "13-phone-mixed" }, { open: "mx" }, 390, opened("mx")),
);
export const PhoneHike = meta.story(
  board({ board: "14-phone-hike" }, { open: "h" }, 390, opened("h")),
);

// ---------- 15–32: routines in other states

const notReady = both(opened("hs"), count(/^Not ready to use yet/));
const retired = both(opened("o"), count(/^Retired: it isn’t listed/));
export const NewRoutine = meta.story(
  board({ board: "15-new-routine" }, { open: "t" }, 1440, opened("t")),
);
export const NotReady = meta.story(
  board({ board: "16-not-ready" }, { open: "hs" }, 1440, notReady),
);
export const Retired = meta.story(
  board({ board: "17-retired" }, { open: "o", on: { ret: true } }, 1440, retired),
);
export const PhoneNewRoutine = meta.story(
  board({ board: "18-phone-new-routine" }, { open: "t" }, 390, opened("t")),
);
export const PhoneNotReady = meta.story(
  board({ board: "19-phone-not-ready" }, { open: "hs" }, 390, notReady),
);
export const PhoneRetired = meta.story(
  board({ board: "20-phone-retired" }, { open: "o", on: { ret: true } }, 390, retired),
);
export const Changed = meta.story(
  board({ board: "21-changed" }, { open: "fb" }, 1440, opened("fb")),
);
export const WellkinRetired = meta.story(
  board({ board: "22-wellkin-retired" }, { open: "wr" }, 1440, opened("wr")),
);
export const Partial = meta.story(board({ board: "23-partial" }, { open: "x" }, 1440, opened("x")));
export const PhoneChanged = meta.story(
  board({ board: "24-phone-changed" }, { open: "fb" }, 390, opened("fb")),
);
export const PhoneWellkinRetired = meta.story(
  board({ board: "25-phone-wellkin-retired" }, { open: "wr" }, 390, opened("wr")),
);
export const PhonePartial = meta.story(
  board({ board: "26-phone-partial" }, { open: "x" }, 390, opened("x")),
);
export const MissingKit = meta.story(
  board({ board: "27-missing-kit" }, { open: "lp" }, 1440, opened("lp")),
);
export const LongSeries = meta.story(
  board({ board: "28-long-series" }, { open: "ls" }, 1440, opened("ls")),
);
export const Notes = meta.story(
  board({ board: "29-notes" }, { open: "nt", seto: { nt1: true } }, 1440, both(opened("nt"), sets)),
);
export const PhoneMissingKit = meta.story(
  board({ board: "30-phone-missing-kit" }, { open: "lp" }, 390, opened("lp")),
);
export const PhoneLongSeries = meta.story(
  board({ board: "31-phone-long-series" }, { open: "ls" }, 390, opened("ls")),
);
export const PhoneNotes = meta.story(
  board(
    { board: "32-phone-notes" },
    { open: "nt", seto: { nt1: true } },
    390,
    both(opened("nt"), sets),
  ),
);

// ---------- 33–40: Wellkin's routines, copies and groups

const copied = count(/^Copied to your routines/);
const group = heading("Three-day full body");
const inGroup = both(opened("f2"), count(/^In this group/));
export const Wellkin = meta.story(
  board({ board: "33-wellkin" }, { open: "s1" }, 1440, opened("s1")),
);
export const Copied = meta.story(board({ board: "34-copied" }, { copied: "s1" }, 1440, copied));
export const Group = meta.story(board({ board: "35-group" }, { col: "c1" }, 1440, group));
export const GroupRoutine = meta.story(
  board({ board: "36-group-routine" }, { col: "c1", open: "f2" }, 1440, inGroup),
);
export const PhoneWellkin = meta.story(
  board({ board: "37-phone-wellkin" }, { open: "s1" }, 390, opened("s1")),
);
export const PhoneCopied = meta.story(
  board({ board: "38-phone-copied" }, { copied: "s1" }, 390, copied),
);
export const PhoneGroup = meta.story(board({ board: "39-phone-group" }, { col: "c1" }, 390, group));
export const PhoneGroupRoutine = meta.story(
  board({ board: "40-phone-group-routine" }, { col: "c1", open: "f2" }, 390, inGroup),
);

// ---------- 41–49: finding

const lowerBack = { work: ["lower-back"] };
export const Muscle = meta.story(
  board(
    { board: "41-muscle" },
    { ...lowerBack, eqo: { d: true } },
    1440,
    both(results, async (canvas) => {
      const open = (await canvas.findAllByRole("button", { expanded: true }, WAIT)).filter(
        (b: HTMLElement) => b.className.includes("relative z-1"),
      );
      await expect(open.length).toBeGreaterThan(0);
    }),
  ),
);
export const Wide = meta.story(board({ board: "42-wide" }, lowerBack, 1920, results));
export const Main = meta.story(
  board({ board: "43-main" }, {}, 1440, count(/^Made to go together/)),
);
export const Phone = meta.story(
  board({ board: "44-phone" }, {}, 390, count(/^Made to go together/)),
);
export const PhoneMuscles = meta.story(
  board({ board: "45-phone-muscles" }, { ...lowerBack, sheet: "muscles" }, 390, dialog("Muscles")),
);
export const PhoneFilters = meta.story(
  board(
    { board: "46-phone-filters" },
    { sheet: "filters", on: { fits: true, "Level:Beginner": true } },
    390,
    dialog("Filters"),
  ),
);
export const PhoneResults = meta.story(
  board({ board: "47-phone-results" }, lowerBack, 390, results),
);
const context = async (canvas: Canvas) => {
  await expect(await canvas.findByRole("group", { name: nameOf("u") }, WAIT)).toBeVisible();
};
export const Context = meta.story(
  board({ board: "48-context" }, { ctx: "u", sheet: null }, 1440, context),
);
export const PhoneContext = meta.story(
  board({ board: "49-phone-context" }, { ctx: "u", sheet: "muscles" }, 390, async (canvas) => {
    await dialog("Muscles")(canvas);
  }),
);

// ---------- 50–61: empty, failing and missing

const noEquipment = button("List your equipment");
const noMatch = button("Clear search and filters");
const noRoutines = heading("No routines yet");
const loading = async (canvas: Canvas) => {
  await expect(await canvas.findByRole("status", { name: /loading/i }, WAIT)).toBeVisible();
};
const failed = async (canvas: Canvas) => {
  await expect(await canvas.findByRole("alert", {}, WAIT)).toBeVisible();
};
const missing = heading("This routine isn’t available");
const NO_MATCH = { q: "yoga", on: { "Level:Advanced": true } };
export const NoEquipment = meta.story(
  board({ board: "50-no-equipment" }, { noeq: true }, 1440, noEquipment),
);
export const NoMatch = meta.story(board({ board: "51-no-match" }, NO_MATCH, 1440, noMatch));
export const NoRoutines = meta.story(
  board({ board: "52-no-routines" }, { empty: true }, 1440, noRoutines),
);
export const Loading = meta.story(
  board({ board: "53-loading" }, { load: "pending" }, 1440, loading),
);
export const Failed = meta.story(board({ board: "54-failed" }, { load: "error" }, 1440, failed));
export const Missing = meta.story(board({ board: "55-missing" }, { missing: true }, 1440, missing));
export const PhoneNoEquipment = meta.story(
  board(
    { board: "56-phone-no-equipment" },
    { noeq: true, sheet: "filters" },
    390,
    async (canvas) => {
      await dialog("Filters")(canvas);
    },
  ),
);
export const PhoneNoMatch = meta.story(
  board({ board: "57-phone-no-match" }, NO_MATCH, 390, noMatch),
);
export const PhoneNoRoutines = meta.story(
  board({ board: "58-phone-no-routines" }, { empty: true }, 390, noRoutines),
);
export const PhoneLoading = meta.story(
  board({ board: "59-phone-loading" }, { load: "pending" }, 390, loading),
);
export const PhoneFailed = meta.story(
  board({ board: "60-phone-failed" }, { load: "error" }, 390, failed),
);
export const PhoneMissing = meta.story(
  board({ board: "61-phone-missing" }, { missing: true }, 390, missing),
);

// ---------- 62–66: other widths

export const Tablet = meta.story(board({ board: "62-820" }, lowerBack, 820, results));
export const TabletOpen = meta.story(
  board({ board: "63-820-open" }, { open: "mx" }, 820, opened("mx")),
);
export const Narrow = meta.story(
  board({ board: "64-phone320" }, { ...lowerBack, thumbs: false }, 320, results),
);
export const NarrowOpen = meta.story(
  board({ board: "65-phone320-open" }, { open: "u", seto: { u2: true }, thumbs: false }, 320, sets),
);
export const NarrowIntervals = meta.story(
  board({ board: "66-phone320-intervals" }, { open: "rw" }, 320, opened("rw")),
);

// ---------- 67: states

/** A routine row with keyboard focus, from the States board; hover and the rest are shot per part. */
export const States = meta.story({
  parameters: { board: "67-states" },
  ...VIEW[1440],
  play: async ({ canvas }) => {
    const row = await canvas.findByRole("button", { name: nameOf("u") }, WAIT);
    row.focus();
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}{Tab}");
    await expect(row).toHaveFocus();
  },
});
