/* oxlint-disable -- PROTOTYPE (#241): throwaway, never merged. */
// PROTOTYPE (#241 Exercise Library browse and detail composition). Throwaway: never merged.
// Three structurally different compositions of the Exercise Library inside the real app frame,
// switched by the floating bar (or ← →), `?variant=A|B|C` in the in-story address. Run
// `pnpm storybook` and open Prototype/Exercise Library. Use the toolbar viewport for phone widths.
// State (favourites, available equipment) is in memory; the bar sets the equipment state.
import { ClockProvider, ModuleHeader } from "@wellkin/core/web";
import { createMemoryRouter, Outlet, type RouteObject, useSearchParams } from "react-router";
import { userEvent } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { storyClock } from "../../../../../.storybook/story-clock.ts";
import { AppFrame } from "../../frame/app-frame.tsx";
import { frameHandlers, RoutedApp } from "../../frame/app-frame.fixtures.tsx";
import { routes } from "../../routes.tsx";
import { PrototypeStateProvider, PrototypeSwitcher, PrototypeText, t, TABS } from "./shared.tsx";
import { VariantA } from "./variant-a.tsx";
import { VariantA2 } from "./variant-a2.tsx";
import { EquipmentSettings } from "./equipment-settings.tsx";
import type { Available } from "./data.ts";
import { VariantB } from "./variant-b.tsx";
import { VariantC } from "./variant-c.tsx";

const VARIANTS = [
  { key: "A2", name: "Catalogue panel, refined", Component: VariantA2 },
  { key: "A", name: "Catalogue panel", Component: VariantA },
  { key: "B", name: "Families first", Component: VariantB },
  { key: "C", name: "Browse, then a page", Component: VariantC },
] as const;

function TrainingRoot({ initial }: { initial?: Available | undefined }) {
  return (
    <PrototypeText>
      <PrototypeStateProvider {...(initial ? { initial } : {})}>
        <div className="flex flex-col gap-6 pb-24">
          <ModuleHeader title={t("Training")} tabs={TABS} />
          <Outlet />
        </div>
        <PrototypeSwitcher variants={VARIANTS} />
      </PrototypeStateProvider>
    </PrototypeText>
  );
}

function ExercisesTab() {
  const [params] = useSearchParams();
  const { Component } = VARIANTS.find(({ key }) => key === params.get("variant")) ?? VARIANTS[0];
  return <Component />;
}

function EquipmentTab() {
  return (
    <section aria-labelledby="equipment" className="flex flex-col gap-4">
      <h2 id="equipment" className="sr-only">
        Your equipment
      </h2>
      <EquipmentSettings />
    </section>
  );
}

function prototypeRoutes(initial?: Available): RouteObject[] {
  const pages = routes.flatMap((frame) => frame.children ?? []);
  return [
    {
      Component: AppFrame,
      children: [
        {
          path: "/training",
          element: <TrainingRoot initial={initial} />,
          children: [
            { path: "exercises/:exercise?", element: <ExercisesTab /> },
            { path: "equipment", element: <EquipmentTab /> },
          ],
        },
        ...pages,
      ],
    },
  ];
}

function PrototypeApp({ path, equipment }: { path: string; equipment?: Available }) {
  return (
    <ClockProvider clock={storyClock}>
      <RoutedApp
        path={path}
        router={createMemoryRouter(prototypeRoutes(equipment), { initialEntries: [path] })}
      />
    </ClockProvider>
  );
}

const meta = preview.meta({
  title: "Prototype/Exercise Library",
  component: PrototypeApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/training/exercises?variant=A" },
  beforeEach: ({ msw }) => {
    msw.use(...frameHandlers());
  },
});

const at = (path: string, equipment?: Available) => ({
  args: { path, ...(equipment ? { equipment } : {}) },
});
const NOT_SET_UP: Available = { kind: "notSetUp" };

// Refined (A2): the validation set from the first review.
/** A realistically populated catalogue, equipment listed. */
export const RefinedCatalogue = meta.story(at("/training/exercises?variant=A2"));
/** Filters open with two on, Fits my equipment on: unknowns counted. */
export const RefinedFiltered = meta.story(
  at("/training/exercises?variant=A2&fits=1&category=Strength&muscle=Lats"),
);
/** A strength exercise with a family: facts beside muscles, variations before reference. */
export const RefinedPullUp = meta.story(at("/training/exercises/pull-up?variant=A2"));
/** A non-strength exercise: no family, no muscles, no movement. */
export const RefinedRunning = meta.story(at("/training/exercises/running?variant=A2"));
/** A sport with equipment not specified. */
export const RefinedPickleball = meta.story(at("/training/exercises/pickleball?variant=A2"));
/** An incomplete custom exercise: no description, equipment not specified. */
export const RefinedIncompleteCustom = meta.story(
  at("/training/exercises/sandbag-carry?variant=A2"),
);
/** First visit: equipment not set up, so the catalogue offers to list it. */
export const RefinedNotSetUp = meta.story(at("/training/exercises?variant=A2", NOT_SET_UP));
/** First equipment configuration: nothing chosen yet. */
export const EquipmentFirstTime = meta.story(at("/training/equipment", NOT_SET_UP));
/** Equipment listed. */
export const EquipmentListed = meta.story(at("/training/equipment"));
/** No equipment, explicitly. */
export const EquipmentNone = meta.story(at("/training/equipment", { kind: "none" }));

/** Equipment listed, every item unticked: the draft reads as no equipment, Clear offered. */
export const EquipmentLastItemRemoved = meta.story({
  ...at("/training/equipment"),
  play: async ({ canvas }) => {
    const boxes = await canvas.findAllByRole("checkbox", { checked: true }, { timeout: 10_000 });
    for (const box of boxes) await userEvent.click(box);
  },
});
/** Equipment listed, Clear equipment preferences chosen, not yet saved. */
export const EquipmentClearing = meta.story({
  ...at("/training/equipment"),
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole(
        "button",
        { name: "Clear equipment preferences" },
        { timeout: 10_000 },
      ),
    );
  },
});
/** Narrow catalogue with Filters opened: the sheet. */
export const RefinedNarrowFilterSheet = meta.story({
  ...at("/training/exercises?variant=A2&category=Strength"),
  globals: { viewport: { value: "mobile1" } },
  play: async ({ canvas }) => {
    await userEvent.click(
      await canvas.findByRole("button", { name: /^Filters/ }, { timeout: 10_000 }),
    );
  },
});

// First round, for comparison.

export const AList = meta.story(at("/training/exercises?variant=A"));
export const ADetail = meta.story(at("/training/exercises/pull-up?variant=A"));
export const BList = meta.story(at("/training/exercises?variant=B"));
export const BDetail = meta.story(at("/training/exercises/pull-up?variant=B"));
export const CList = meta.story(at("/training/exercises?variant=C"));
export const CDetail = meta.story(at("/training/exercises/pull-up?variant=C"));
/** Variant A, filtered to what fits the equipment, with unknowns counted. */
export const AFits = meta.story(at("/training/exercises?variant=A&fits=1"));
