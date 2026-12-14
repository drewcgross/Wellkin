import type { WebModuleRoute } from "@wellkin/core/web";
import type { RouteObject } from "react-router";
import { AppFrame } from "./frame/app-frame.tsx";
import { Home } from "./home/home.tsx";
import { webModules } from "../modules.ts";
import { Settings } from "./settings/settings.tsx";

const routeOf = ({ path, lazy, children }: WebModuleRoute): RouteObject =>
  children ? { path, lazy, children: children.map(routeOf) } : { path, lazy };

// Every page renders inside the frame, which owns the landmarks; a page supplies its one h1.
export const routes: RouteObject[] = [
  {
    Component: AppFrame,
    children: [
      { path: "/", Component: Home },
      { path: "/settings", Component: Settings },
      ...webModules.flatMap((module) => module.routes.map(routeOf)),
    ],
  },
];
