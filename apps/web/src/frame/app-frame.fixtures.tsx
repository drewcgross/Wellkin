// The app frame's stories share these: the app's real route tree in memory, and the API answers
// every page they open needs.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { measurementList } from "@wellkin/biometrics/seed";
import { ClientProvider, createClient } from "@wellkin/client";
import { createTextRenderer } from "@wellkin/core";
import { TextProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { createMemoryRouter, RouterProvider } from "react-router";
import { appCatalogue } from "../../modules.ts";
import { routes } from "../routes.tsx";
import { StoryFormats } from "../../../../.storybook/date-time-formats.ts";

export const USER_GET = "/api/capabilities/core/user/get";
const PREFS_GET = "/api/capabilities/core/prefs/get";
const LIST_MEASUREMENTS = "/api/capabilities/modules/biometrics/listMeasurements";
const LIST_TRACKING_GROUPS = "/api/capabilities/modules/biometrics/listTrackingGroups";
const LIST_CHECK_INS = "/api/capabilities/modules/biometrics/listCheckIns";
const LIST_RECORDINGS = "/api/capabilities/modules/biometrics/listRecordings";
export const LIST_OWNERS = "/api/capabilities/system/content/listOwners";
export const LIST_VERSIONS = "/api/capabilities/system/content/listVersions";
export const PERSONAL_DETAILS_GET = "/api/capabilities/system/account/getPersonalDetails";
export const AVATAR_GET = "/api/capabilities/system/account/getAvatar";
export const ACCOUNT_GET = "/api/capabilities/system/account/getAccount";
export const LIST_VOCABULARIES = "/api/capabilities/modules/training/listVocabularies";
export const ADA_ID = "019ca8bb-b5c0-7000-8000-00000000000a";

type FrameRouter = ReturnType<typeof frameRouter>;

const renderText = createTextRenderer({ bundled: appCatalogue });

/** How the server answers a dark module's capability. */
export const unavailable = () =>
  HttpResponse.json(
    { ok: false, error: { code: "unavailable", message: "Capability unavailable" } },
    { status: 503 },
  );

/** The app's real route tree in memory, opened at `path`. */
export const frameRouter = (path: string) => createMemoryRouter(routes, { initialEntries: [path] });

// The app's real route tree in memory, so the frame is exercised exactly as the SPA mounts it. A
// story that reads where the app ends up passes its own `router`.
export function RoutedApp({ path, router }: { path: string; router?: FrameRouter }) {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <RouterProvider router={router ?? frameRouter(path)} />
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

/** The answers every frame story starts from: Ada, not an administrator, with empty Biometrics. */
export const frameHandlers = () => [
  http.post(USER_GET, () =>
    HttpResponse.json({ ok: true, value: { id: ADA_ID, administrator: false } }),
  ),
  http.post(PERSONAL_DETAILS_GET, () =>
    HttpResponse.json({
      ok: true,
      value: {
        firstName: "Ada",
        lastName: null,
        preferredName: null,
        pronouns: null,
        dateOfBirth: null,
        shortName: "Ada",
        fullName: "Ada",
        version: 1,
      },
    }),
  ),
  http.post(AVATAR_GET, () =>
    HttpResponse.json({ ok: true, value: { choice: "initials", initials: "A" } }),
  ),
  http.post(ACCOUNT_GET, () =>
    HttpResponse.json({ ok: true, value: { username: "ada", email: "ada@example.com" } }),
  ),
  http.post(PREFS_GET, () =>
    HttpResponse.json({
      ok: true,
      value: { unitSystem: "metric", timeZone: "UTC", ...StoryFormats.Default, version: 1 },
    }),
  ),
  http.post(LIST_MEASUREMENTS, () => HttpResponse.json({ ok: true, value: measurementList() })),
  http.post(LIST_TRACKING_GROUPS, () => HttpResponse.json({ ok: true, value: { items: [] } })),
  http.post(LIST_CHECK_INS, () => HttpResponse.json({ ok: true, value: { items: [] } })),
  // Training's catalogue read, which tells an administrator's frame that Training answers.
  http.post(LIST_VOCABULARIES, () =>
    HttpResponse.json({
      ok: true,
      value: { activityCategories: [], equipment: [], families: [] },
    }),
  ),
  http.post(LIST_RECORDINGS, () =>
    HttpResponse.json({ ok: true, value: { items: [], nextCursor: null } }),
  ),
];

/** Ada as an administrator: put it before `frameHandlers()`, as the first match answers. */
export const administratorHandler = () =>
  http.post(USER_GET, () =>
    HttpResponse.json({ ok: true, value: { id: ADA_ID, administrator: true } }),
  );
