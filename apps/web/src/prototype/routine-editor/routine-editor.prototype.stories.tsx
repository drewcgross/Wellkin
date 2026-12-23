/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295 Routine editor composition). Throwaway: never merged.
// Three structurally different routine editors inside the real app frame, switched by the
// floating bar (or ← →), `?variant=A|B|C` in the in-story address. Run `pnpm storybook` and open
// Prototype/Routine Editor; use the toolbar viewport for phone widths. Routines are in memory:
// Save keeps the change until the story reloads. The Routines list here is a stand-in; browse
// and detail are "Routines browse and detail composition" (#296).
import { ButtonLink, ClockProvider, type ModuleTab, ModuleHeader } from "@wellkin/core/web";
import { useState } from "react";
import {
  createMemoryRouter,
  Link,
  Outlet,
  type RouteObject,
  useParams,
  useSearchParams,
} from "react-router";
import { userEvent } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { storyClock } from "../../../../../.storybook/story-clock.ts";
import { AppFrame } from "../../frame/app-frame.tsx";
import { frameHandlers, RoutedApp } from "../../frame/app-frame.fixtures.tsx";
import { routes } from "../../routes.tsx";
import { exerciseCount, readiness } from "./data.ts";
import type { EditorProps } from "./editor.tsx";
import {
  blankRoutine,
  PrototypeStateProvider,
  PrototypeSwitcher,
  PrototypeText,
  t,
  usePrototypeState,
} from "./shared.tsx";
import { VariantA } from "./variant-a.tsx";
import { VariantB } from "./variant-b.tsx";
import { VariantC } from "./variant-c.tsx";
import { VariantD } from "./variant-d.tsx";
import { VariantE } from "./variant-e.tsx";

const VARIANTS = [
  { key: "E", name: "Composition workspace", Component: VariantE },
  { key: "D", name: "Readable list, edited in place", Component: VariantD },
  { key: "A", name: "One form", Component: VariantA },
  { key: "B", name: "Outline and step", Component: VariantB },
  { key: "C", name: "Read, then edit a step", Component: VariantC },
] as const;

const TABS: readonly ModuleTab[] = [
  { to: "/training/exercises", label: t("Exercises") },
  { to: "/training/routines", label: t("Routines") },
  { to: "/training/equipment", label: t("Your equipment") },
];

function TrainingRoot() {
  return (
    <PrototypeText>
      <PrototypeStateProvider>
        <div className="flex flex-col gap-6 pb-24">
          <ModuleHeader title={t("Training")} tabs={TABS} />
          <Outlet />
        </div>
        <PrototypeSwitcher variants={VARIANTS} />
      </PrototypeStateProvider>
    </PrototypeText>
  );
}

/** Stand-in list: just enough to open each acceptance routine's editor. */
function RoutinesStandIn() {
  const { routines } = usePrototypeState();
  const [params] = useSearchParams();
  const variant = params.get("variant") ?? "A";
  return (
    <div className="flex max-w-xl flex-col gap-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl">Routines</h2>
          <p className="text-text-muted text-sm">Stand-in list (browse is #296).</p>
        </div>
        <ButtonLink to={`/training/routines/new?variant=${variant}`}>New routine</ButtonLink>
      </div>
      <ul className="border-border bg-surface divide-border divide-y rounded-lg border">
        {routines.map((r) => {
          const ready = readiness(r).ready;
          return (
            <li key={r.id}>
              <Link
                to={`/training/routines/${r.id}/edit?variant=${variant}`}
                className="hover:bg-bg flex min-h-11 flex-col px-3 py-2 no-underline"
              >
                <span className="font-semibold">{r.name}</span>
                <span className="text-text-muted text-sm">
                  {exerciseCount(r)} exercises{ready ? "" : " · not ready to use"}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Editor({ isNew }: { isNew: boolean }) {
  const { routines } = usePrototypeState();
  const id = useParams().routine;
  const [params] = useSearchParams();
  const [fresh] = useState(blankRoutine);
  const initial = isNew ? fresh : routines.find((r) => r.id === id);
  if (!initial) return <p>No such routine.</p>;
  const { Component } = VARIANTS.find(({ key }) => key === params.get("variant")) ?? VARIANTS[0];
  const props: EditorProps = { initial, isNew };
  return <Component key={initial.id} {...props} />;
}

const StandIn = ({ what }: { what: string }) => (
  <p className="text-text-muted">{what} isn't part of this prototype.</p>
);

function prototypeRoutes(): RouteObject[] {
  const pages = routes.flatMap((frame) => frame.children ?? []);
  return [
    {
      Component: AppFrame,
      children: [
        {
          path: "/training",
          element: <TrainingRoot />,
          children: [
            { path: "routines", element: <RoutinesStandIn /> },
            { path: "routines/new", element: <Editor isNew /> },
            { path: "routines/:routine/edit", element: <Editor isNew={false} /> },
            { path: "routines/:routine", element: <RoutinesStandIn /> },
            { path: "exercises/*", element: <StandIn what="The Exercise Library" /> },
            { path: "equipment", element: <StandIn what="Your equipment" /> },
          ],
        },
        ...pages,
      ],
    },
  ];
}

function PrototypeApp({ path }: { path: string }) {
  return (
    <ClockProvider clock={storyClock}>
      <RoutedApp
        path={path}
        router={createMemoryRouter(prototypeRoutes(), { initialEntries: [path] })}
      />
    </ClockProvider>
  );
}

const meta = preview.meta({
  title: "Prototype/Routine Editor",
  component: PrototypeApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/training/routines?variant=A" },
  beforeEach: ({ msw }) => {
    msw.use(...frameHandlers());
  },
});

const edit = (id: string, variant = "A") => ({
  args: { path: `/training/routines/${id}/edit?variant=${variant}` },
});
const PHONE = { globals: { viewport: { value: "mobile1" } } };

export const List = meta.story({});
/** 1: warm-up sets, a varied back-off set to failure, recovery, a rest, a retired exercise. */
export const Strength = meta.story(edit("lower-strength"));
/** 2: a two-exercise series, then a set to failure. */
export const Superset = meta.story(edit("upper-superset"));
/** 2: a circuit with a rest inside it and a hold-to-failure finisher. */
export const Circuit = meta.story(edit("circuit"));
/** 3: generic warm-up, run/walk series with walking as an exercise, cooldown. */
export const RunWalk = meta.story(edit("run-walk"));
/** 3: timed holds per side, a note step, a changed exercise. */
export const Mobility = meta.story(edit("mobility"));
/** 4: one activity, no targets. */
export const Hike = meta.story(edit("hike"));
/** 4: a named routine with no steps: saveable, not ready to use. */
export const Empty = meta.story(edit("empty"));
export const New = meta.story({ args: { path: "/training/routines/new?variant=A" } });

export const StrengthPhone = meta.story({ ...edit("lower-strength"), ...PHONE });
export const CircuitPhone = meta.story({ ...edit("circuit"), ...PHONE });
export const StrengthB = meta.story(edit("lower-strength", "B"));
/** B with the back squat open in the step pane. */
export const StrengthBStep = meta.story({
  ...edit("lower-strength", "B"),
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: /^2\s*Barbell back squat/ }, { timeout: 10_000 }),
    );
  },
});
/** C with the back squat's sheet open. */
export const StrengthCSheet = meta.story({
  ...edit("lower-strength", "C"),
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole(
        "button",
        { name: "Edit Barbell back squat, step 2" },
        { timeout: 10_000 },
      ),
    );
  },
});
export const CircuitC = meta.story(edit("circuit", "C"));

// ---------- Variant D (round 2)
const openD =
  (name: RegExp) =>
  async ({
    canvas,
  }: {
    canvas: { findByRole: (role: string, o: object, w: object) => Promise<HTMLElement> };
  }) => {
    await userEvent.click(await canvas.findByRole("button", { name }, { timeout: 10_000 }));
  };
export const StrengthD = meta.story(edit("lower-strength", "D"));
/** D with the back squat open in place. */
export const StrengthDOpen = meta.story({
  ...edit("lower-strength", "D"),
  play: openD(/^Barbell back squat/),
});
export const SupersetD = meta.story(edit("upper-superset", "D"));
export const CircuitD = meta.story(edit("circuit", "D"));
export const RunWalkD = meta.story(edit("run-walk", "D"));
export const HikeD = meta.story({ ...edit("hike", "D"), play: openD(/^Hiking/) });
export const EmptyD = meta.story(edit("empty", "D"));
/** D's picker: several exercises ticked, ready to add as a series. */
export const PickerD = meta.story({
  ...edit("empty", "D"),
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: "Add exercises" }, { timeout: 10_000 }),
    );
    await userEvent.click(await canvas.findByRole("checkbox", { name: /Barbell bench press/ }));
    await userEvent.click(await canvas.findByRole("checkbox", { name: /Barbell bent-over row/ }));
  },
});
export const StrengthDPhone = meta.story({
  ...edit("lower-strength", "D"),
  ...PHONE,
  play: openD(/^Barbell back squat/),
});
export const CircuitDPhone = meta.story({ ...edit("circuit", "D"), ...PHONE });
export const RunWalkDPhone = meta.story({ ...edit("run-walk", "D"), ...PHONE });
export const PickerDPhone = meta.story({ ...PickerD.input, ...PHONE });

// ---------- Variant E (round 3): the reviewed composition, refined
const TABLET = { globals: { viewport: { value: "tablet" } } };
const clickE =
  (name: RegExp | string) =>
  async ({
    canvas,
  }: {
    canvas: { findByRole: (role: string, o: object, w: object) => Promise<HTMLElement> };
  }) => {
    await userEvent.click(await canvas.findByRole("button", { name }, { timeout: 10_000 }));
  };
export const StrengthE = meta.story(edit("lower-strength", "E"));
/** The squat's set table open. */
export const StrengthESets = meta.story({
  ...edit("lower-strength", "E"),
  play: clickE("Edit sets, Barbell back squat"),
});
export const SupersetE = meta.story(edit("upper-superset", "E"));
/** Adding into the series: ringed, and named in the library. */
export const SupersetEAdding = meta.story({
  ...edit("upper-superset", "E"),
  play: clickE("+ Add to series"),
});
export const SeveralSeriesE = meta.story(edit("push-pull", "E"));
export const CircuitE = meta.story(edit("circuit", "E"));
export const RunWalkE = meta.story(edit("run-walk", "E"));
export const MobilityE = meta.story(edit("mobility", "E"));
export const HikeE = meta.story(edit("hike", "E"));
export const EmptyE = meta.story(edit("empty", "E"));
export const NewE = meta.story({ args: { path: "/training/routines/new?variant=E" } });
export const StrengthETablet = meta.story({ ...edit("lower-strength", "E"), ...TABLET });
export const SeveralSeriesETablet = meta.story({ ...edit("push-pull", "E"), ...TABLET });
export const StrengthEPhone = meta.story({ ...edit("lower-strength", "E"), ...PHONE });
export const StrengthESetsPhone = meta.story({
  ...edit("lower-strength", "E"),
  ...PHONE,
  play: clickE("Edit sets, Barbell back squat"),
});
export const SeveralSeriesEPhone = meta.story({ ...edit("push-pull", "E"), ...PHONE });
export const RunWalkEPhone = meta.story({ ...edit("run-walk", "E"), ...PHONE });
