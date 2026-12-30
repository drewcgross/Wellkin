/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). The prototype's routes inside the real app frame, over one in-memory store.
import { ClockProvider, type ModuleTab, ModuleHeader } from "@wellkin/core/web";
import { useLayoutEffect, useRef } from "react";
import { createMemoryRouter, Outlet, type RouteObject, useLocation } from "react-router";
import { storyClock } from "../../../../../.storybook/story-clock.ts";
import { RoutedApp } from "../../frame/app-frame.fixtures.tsx";
import { AppFrame } from "../../frame/app-frame.tsx";
import { routes } from "../../routes.tsx";
import { GroupPage } from "./editor.tsx";
import { GroupList } from "./list.tsx";
import "./routine-groups.css";
import { GROUPS_PATH, type Init, StoreProvider } from "./store.tsx";
import { PrototypeText, t } from "./text.tsx";
import { Sprite } from "./ui.tsx";

const ADMINISTRATION = "/training/administration";
const TABS: readonly ModuleTab[] = [
  { to: `${ADMINISTRATION}/exercises`, label: t("Exercises") },
  { to: `${ADMINISTRATION}/routines`, label: t("Routines") },
  { to: GROUPS_PATH, label: t("Routine groups") },
  { to: `${ADMINISTRATION}/equipment`, label: t("Equipment") },
  { to: `${ADMINISTRATION}/activity-categories`, label: t("Activity categories") },
  { to: `${ADMINISTRATION}/families`, label: t("Exercise families") },
  { to: `${ADMINISTRATION}/built-in`, label: t("Built-in definitions") },
];

/** Core's tab row doesn't scroll to the current tab yet: the boards draw it in view on a phone. */
function Catalogue() {
  const page = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    const show = () => {
      const tab = page.current?.querySelector('nav [aria-current="page"]')?.closest("li");
      const row = tab?.parentElement;
      if (!tab || !row) return;
      // 60px of the tab before stays in view, as drawn.
      row.scrollLeft += tab.getBoundingClientRect().left - row.getBoundingClientRect().left - 60;
    };
    show();
    // The tabs change width when the font arrives.
    void document.fonts.ready.then(show);
  }, [pathname]);
  return (
    <div className="page" ref={page}>
      <ModuleHeader title={t("Training catalogue")} tabs={TABS} />
      <Outlet />
    </div>
  );
}

const prototypeRoutes = (init: Init): RouteObject[] => [
  {
    Component: AppFrame,
    children: [
      {
        path: ADMINISTRATION,
        element: (
          <PrototypeText>
            <StoreProvider init={init}>
              <div className="rga">
                <Sprite />
                <Outlet />
              </div>
            </StoreProvider>
          </PrototypeText>
        ),
        children: [
          { path: "routine-groups/:id", element: <GroupPage /> },
          {
            element: <Catalogue />,
            children: [
              { path: "routine-groups", element: <GroupList /> },
              { path: "*", element: <p className="mu">This tab isn’t part of the prototype.</p> },
            ],
          },
        ],
      },
      ...routes.flatMap((frame) => frame.children ?? []),
    ],
  },
];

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
