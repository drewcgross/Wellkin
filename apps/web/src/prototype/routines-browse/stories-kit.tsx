/* oxlint-disable -- PROTOTYPE (#296): throwaway, never merged. */
// PROTOTYPE (#296). What the routines browse stories share: the prototype app inside the real
// frame, the boards' viewports and the plays' small helpers.
import { ClockProvider, type ModuleTab, ModuleHeader } from "@wellkin/core/web";
import { createMemoryRouter, Outlet, type RouteObject } from "react-router";
import { storyClock } from "../../../../../.storybook/story-clock.ts";
import { AppFrame } from "../../frame/app-frame.tsx";
import { RoutedApp } from "../../frame/app-frame.fixtures.tsx";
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

export function PrototypeApp({ path, init }: { path: string; init: Init }) {
  return (
    <ClockProvider clock={storyClock}>
      <RoutedApp
        path={path}
        router={createMemoryRouter(prototypeRoutes(init), { initialEntries: [path] })}
      />
    </ClockProvider>
  );
}

export const size = (width: number, height = 1000) => ({
  name: `${width}`,
  styles: { width: `${width}px`, height: `${height}px` },
});

// oxlint-disable-next-line typescript/no-explicit-any -- Storybook's canvas
export type Canvas = any;
export const WAIT = { timeout: 10_000 };
export const nameOf = (id: string) =>
  (R.find((q: { id: string }) => q.id === id)?.name ?? id) as string;

export const VIEW = {
  320: { globals: { viewport: { value: "w320" } } },
  390: { globals: { viewport: { value: "w390" } } },
  820: { globals: { viewport: { value: "w820" } } },
  1440: { globals: { viewport: { value: "w1440" } } },
  1920: { globals: { viewport: { value: "w1920" } } },
} as const;
