import { LeaveGuards } from "@wellkin/core/web";
import { Outlet, type RouteObject } from "react-router";

/**
 * `routes` under the one router blocker the app frame gives every page's guards against losing
 * unsaved work, for a story that renders a page with a guard but not the frame.
 */
export const withLeaveGuards = (routes: RouteObject[]): RouteObject[] => [
  {
    element: (
      <LeaveGuards>
        <Outlet />
      </LeaveGuards>
    ),
    children: routes,
  },
];
