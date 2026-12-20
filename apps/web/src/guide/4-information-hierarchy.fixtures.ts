// UI_COMPOSITION.md section 4's Guide stories share these: the API answers behind the real pages
// they show (Personal details, a measurement's readings, Overview, the Content Studio).
import {
  measurementList,
  metricPointsOf,
  readingOf,
  readingPage,
  recordingOf,
} from "@wellkin/biometrics/seed";
import { goalPage } from "@wellkin/goals/seed";
import type { ModuleTab } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import { ADA_ID, PERSONAL_DETAILS_GET, USER_GET } from "../frame/app-frame.fixtures.tsx";

const API = "/api/capabilities";
const ok = (value: unknown) => HttpResponse.json({ ok: true, value });

/** The string `key` of a request's JSON body, if it has one. */
const field = (body: unknown, key: string): string | undefined => {
  const value: unknown =
    typeof body === "object" && body !== null ? Reflect.get(body, key) : undefined;
  return typeof value === "string" ? value : undefined;
};

/** Biometrics' tabs, for an illustration drawn in the module's place from core components. */
export const BIOMETRICS_TABS: readonly ModuleTab[] = [
  { to: "/biometrics", label: { key: "modules.biometrics.tabs.overview" }, end: true },
  { to: "/biometrics/measurements", label: { key: "modules.biometrics.tabs.measurements" } },
  { to: "/biometrics/recordings", label: { key: "modules.biometrics.tabs.history" } },
  { to: "/biometrics/check-ins", label: { key: "modules.biometrics.tabs.groups" } },
];

/** Ada's details filled in, so every section of Personal details has something to show. */
export const personalDetailsHandlers = () => [
  http.post(PERSONAL_DETAILS_GET, () =>
    ok({
      firstName: "Ada",
      lastName: "Moreno",
      preferredName: null,
      pronouns: "she/her",
      dateOfBirth: "1988-04-12",
      shortName: "Ada",
      fullName: "Ada Moreno",
      version: 1,
    }),
  ),
];

// Ada's weight over the weeks before the story clock's Mar 1, 2026, one reading with a note.
const weights = [
  readingOf("weight", 83.4, "2026-01-09T07:30:00.000Z"),
  readingOf("weight", 82.9, "2026-02-08T07:30:00.000Z"),
  readingOf("weight", 82.2, "2026-02-20T07:30:00.000Z", { note: "After a week away" }),
  readingOf("weight", 81.6, "2026-02-27T07:30:00.000Z"),
];

/** The Weight measurement and its readings, newest first, for Biometrics' Measurements tab. */
export const weightHandlers = () => [
  http.post(`${API}/modules/biometrics/listMeasurements`, () =>
    ok(measurementList({}, ["weight"])),
  ),
  http.post(`${API}/modules/biometrics/listReadings`, async ({ request }) => {
    const body: unknown = await request.json();
    const measurement = field(body, "measurement");
    const to = field(body, "to");
    return ok(
      readingPage(
        ...weights
          .filter((reading) => reading.measurement === measurement)
          .filter((reading) => to === undefined || reading.takenAt < to)
          .toSorted((a, b) => b.takenAt.localeCompare(a.takenAt)),
      ),
    );
  }),
  http.post(`${API}/modules/biometrics/metricValues`, () => ok(metricPointsOf(...weights))),
  http.post(`${API}/modules/goals/listGoals`, () => ok(goalPage())),
];

// One morning's weigh-in and waist, and an evening's body fat: three measurement cards.
const morning = (() => {
  const recording = { id: "019ca8bb-b5c0-7000-8000-00000000aaaa", version: 1 };
  const takenAt = "2026-02-28T07:15:00.000Z";
  return recordingOf([
    readingOf("weight", 81.6, takenAt, { recording }),
    readingOf("waist", 88.5, takenAt, { recording }),
  ]);
})();
const evening = recordingOf([readingOf("body-fat", 22.5, "2026-02-26T19:15:00.000Z")]);
const recorded = [morning, evening];
const recordedReadings = recorded.flatMap(({ readings }) => readings);

/** Biometrics' Overview with its measurement cards from Ada's recent recordings. */
export const overviewHandlers = () => [
  http.post(`${API}/modules/biometrics/listMeasurements`, () =>
    ok(measurementList({}, ["weight", "waist", "body-fat"])),
  ),
  http.post(`${API}/modules/biometrics/listReadings`, async ({ request }) => {
    const measurement = field(await request.json(), "measurement");
    return ok(
      readingPage(...recordedReadings.filter((reading) => reading.measurement === measurement)),
    );
  }),
  http.post(`${API}/modules/biometrics/metricValues`, () => ok(metricPointsOf())),
  http.post(`${API}/modules/biometrics/getOverviewSource`, () => ok({ trackingGroup: null })),
  http.post(`${API}/modules/biometrics/listRecordings`, () =>
    ok({ items: recorded, nextCursor: null }),
  ),
];

/** The Content Studio address of the Biometrics draft below. */
export const DRAFT_PATH = "/system/content/modules.biometrics/0190a1b2-0000-7000-8000-000000000003";

const entry = (key: string, wording: string, presentation = "page-text") => ({
  key: `modules.biometrics.${key}`,
  group: key.split(".")[0] ?? key,
  presentation,
  defaultWording: wording,
  wording,
  customized: false,
  invalid: false,
  liveWording: wording,
  parameters: [],
  runtimeDescription: null,
  dialog: null,
  notification: presentation === "notification" ? { kind: "success" } : null,
});

/** Biometrics' versions in the Content Studio. */
export const VERSIONS_PATH = "/system/content/modules.biometrics";

const version = (number: number, state: string, description: string | null) => ({
  id: `0190a1b2-0000-7000-8000-00000000000${number}`,
  owner: "modules.biometrics",
  number,
  description,
  state,
});

/**
 * Ada as an administrator in the Content Studio: Biometrics' wording, a draft of it (the Version 3
 * listed among the versions), and its entries.
 */
export const contentStudioHandlers = () => [
  http.post(USER_GET, () => ok({ id: ADA_ID, administrator: true })),
  http.post(`${API}/system/content/listOwners`, () =>
    ok({
      items: [
        {
          owner: "modules.biometrics",
          name: "modules.biometrics.name",
          entries: 12,
          liveVersion: 2,
          drafts: 1,
        },
      ],
    }),
  ),
  http.post(`${API}/system/content/listVersions`, () =>
    ok({
      items: [
        version(3, "draft", "Plainer reading wording"),
        version(2, "live", "Shorter tab names"),
        version(1, "past", null),
      ],
      nextCursor: null,
    }),
  ),
  http.post(`${API}/system/content/listEntries`, () =>
    ok({
      version: version(3, "draft", "Plainer reading wording"),
      liveVersion: 2,
      items: [
        entry("name", "Biometrics"),
        entry("tabs.overview", "Overview"),
        entry("tabs.measurements", "Measurements"),
        entry("tabs.history", "History"),
        entry("readings.title", "Readings"),
        entry("readings.empty", "Readings you record appear here."),
        entry("readingsTable.date", "Date"),
        entry("readingsTable.value", "Value"),
        entry("readingsTable.note", "Note"),
        entry("readingsTable.correct", "Correct"),
        entry("readingsTable.remove", "Remove"),
        entry("recordings.removed", "Reading removed", "notification"),
      ],
      unused: [],
    }),
  ),
];
