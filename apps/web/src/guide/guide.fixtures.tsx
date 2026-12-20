// The companion's Guide stories share this: the real app frame and route tree on the story clock,
// so an illustration shows the screen as the app draws it and reads the same on every reshoot.
import { ClockProvider } from "@wellkin/core/web";
import type { ReactNode } from "react";
import { createMemoryRouter, type RouteObject } from "react-router";
import { storyClock } from "../../../../.storybook/story-clock.ts";
import { AppFrame } from "../frame/app-frame.tsx";
import { RoutedApp } from "../frame/app-frame.fixtures.tsx";
import { routes } from "../routes.tsx";

/**
 * The real route tree with `page` in place of the page at `path`, still inside the app frame: an
 * illustration composed of real components, such as an Avoid case, shown where the app shows pages.
 */
function routesWith(path: string, page: ReactNode): RouteObject[] {
  const pages = routes.flatMap((frame) => frame.children ?? []);
  return [
    {
      Component: AppFrame,
      children: [{ path, element: page }, ...pages.filter((child) => child.path !== path)],
    },
  ];
}

export interface GuideAppProps {
  /** The address the app opens at. */
  path: string;
  /** Shown at `path` in place of the app's own page; without it, the app's own page shows. */
  page?: ReactNode;
}

/**
 * The app as Ada sees it, opened at `path`, on the story clock. A Guide story adds the API answers
 * its page reads on top of the frame's own (`frameHandlers`).
 */
export function GuideApp({ path, page }: GuideAppProps) {
  return (
    <ClockProvider clock={storyClock}>
      {page === undefined ? (
        <RoutedApp path={path} />
      ) : (
        <RoutedApp
          path={path}
          router={createMemoryRouter(routesWith(path, page), { initialEntries: [path] })}
        />
      )}
    </ClockProvider>
  );
}
