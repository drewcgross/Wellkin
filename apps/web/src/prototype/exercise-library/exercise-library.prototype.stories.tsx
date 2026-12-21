/* oxlint-disable -- PROTOTYPE (#241): throwaway, never merged. */
// PROTOTYPE (#241 Exercise Library browse and detail composition). Throwaway: never merged.
// Three structurally different compositions of the Exercise Library inside the real app frame,
// switched by the floating bar (or ← →), `?variant=A|B|C` in the in-story address. Run
// `pnpm storybook` and open Prototype/Exercise Library. Use the toolbar viewport for phone widths.
// State (favourites, available equipment) is in memory; the bar sets the equipment state.
import { ClockProvider, ModuleHeader } from "@wellkin/core/web";
import { createMemoryRouter, Outlet, type RouteObject, useSearchParams } from "react-router";
import preview from "../../../../../.storybook/preview.tsx";
import { storyClock } from "../../../../../.storybook/story-clock.ts";
import { AppFrame } from "../../frame/app-frame.tsx";
import { frameHandlers, RoutedApp } from "../../frame/app-frame.fixtures.tsx";
import { routes } from "../../routes.tsx";
import {
  EquipmentEditor,
  PrototypeStateProvider,
  PrototypeSwitcher,
  PrototypeText,
  t,
  TABS,
} from "./shared.tsx";
import { VariantA } from "./variant-a.tsx";
import { VariantB } from "./variant-b.tsx";
import { VariantC } from "./variant-c.tsx";

const VARIANTS = [
  { key: "A", name: "Catalogue panel", Component: VariantA },
  { key: "B", name: "Families first", Component: VariantB },
  { key: "C", name: "Browse, then a page", Component: VariantC },
] as const;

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
      <EquipmentEditor />
    </section>
  );
}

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
            { path: "exercises/:exercise?", element: <ExercisesTab /> },
            { path: "equipment", element: <EquipmentTab /> },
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
  title: "Prototype/Exercise Library",
  component: PrototypeApp,
  parameters: { layout: "fullscreen" },
  args: { path: "/training/exercises?variant=A" },
  beforeEach: ({ msw }) => {
    msw.use(...frameHandlers());
  },
});

const at = (path: string) => ({ args: { path } });

export const AList = meta.story(at("/training/exercises?variant=A"));
export const ADetail = meta.story(at("/training/exercises/pull-up?variant=A"));
export const BList = meta.story(at("/training/exercises?variant=B"));
export const BDetail = meta.story(at("/training/exercises/pull-up?variant=B"));
export const CList = meta.story(at("/training/exercises?variant=C"));
export const CDetail = meta.story(at("/training/exercises/pull-up?variant=C"));
/** Variant A, filtered to what fits the equipment, with unknowns counted. */
export const AFits = meta.story(at("/training/exercises?variant=A&fits=1"));
