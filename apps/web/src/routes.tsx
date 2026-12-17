import { ACCOUNT_PATH, PREFERENCES_PATH, type WebModuleRoute } from "@wellkin/core/web";
import { Navigate, type RouteObject } from "react-router";
import { AccountIndex, AccountLayout } from "./account/account-layout.tsx";
import { MODULE_ACCOUNT_TABS } from "./account/account-tabs.ts";
import { AppFrame } from "./frame/app-frame.tsx";
import { Home } from "./home/home.tsx";
import { webModules } from "../modules.ts";
import { Preferences } from "./preferences/preferences.tsx";

const routeOf = ({ path, lazy, children }: WebModuleRoute): RouteObject =>
  children ? { path, lazy, children: children.map(routeOf) } : { path, lazy };

// Every page renders inside the frame, which owns the landmarks; a page supplies its one h1.
export const routes: RouteObject[] = [
  {
    Component: AppFrame,
    children: [
      { path: "/", Component: Home },
      {
        path: ACCOUNT_PATH,
        Component: AccountLayout,
        children: [
          { index: true, Component: AccountIndex },
          { path: PREFERENCES_PATH, Component: Preferences },
          ...MODULE_ACCOUNT_TABS.map(({ path, route }) => ({ path, lazy: route })),
        ],
      },
      // Where preferences lived before My account; old bookmarks still land on them.
      { path: "/settings", element: <Navigate to={PREFERENCES_PATH} replace /> },
      ...webModules.flatMap((module) => module.routes.map(routeOf)),
    ],
  },
];
