// Guide stories on Biometrics pages share these: the module's tabs, and a few readings of Ada's, so
// the pages show her measurements as she'd see them rather than an empty module.
import { measurementList, metricPointsOf, readingOf, readingPage } from "@wellkin/biometrics/seed";
import type { ModuleTab } from "@wellkin/core/web";
import { http } from "msw";
import { API, field, ok } from "./api.fixtures.ts";

/**
 * Biometrics' tabs, for an illustration drawn in the module's place from core components. They
 * mirror the module's own, which it keeps to its layout rather than its public entrypoints.
 */
export const BIOMETRICS_TABS: readonly ModuleTab[] = [
  { to: "/biometrics", label: { key: "modules.biometrics.tabs.overview" }, end: true },
  { to: "/biometrics/measurements", label: { key: "modules.biometrics.tabs.measurements" } },
  { to: "/biometrics/recordings", label: { key: "modules.biometrics.tabs.history" } },
  { to: "/biometrics/check-ins", label: { key: "modules.biometrics.tabs.groups" } },
];

// Ada's waist and weight over the 90 days before the story clock's Mar 1, 2026: enough for the
// list's latest values and a chart in the waist's detail.
const readings = [
  readingOf("waist", 90.5, "2025-12-10T07:30:00.000Z"),
  readingOf("waist", 89.8, "2026-01-09T07:30:00.000Z"),
  readingOf("waist", 89.1, "2026-02-08T07:30:00.000Z"),
  readingOf("waist", 88.5, "2026-02-28T07:30:00.000Z"),
  readingOf("weight", 81.6, "2026-02-27T07:30:00.000Z"),
];

/** What Biometrics' Measurements tab reads, over `readings`. */
export const measurementHandlers = () => [
  http.post(`${API}/modules/biometrics/listMeasurements`, () =>
    ok(measurementList({}, ["weight", "waist"])),
  ),
  http.post(`${API}/modules/biometrics/listReadings`, async ({ request }) => {
    const measurement = field(await request.json(), "measurement");
    return ok(
      readingPage(
        ...readings
          .filter((reading) => measurement === undefined || reading.measurement === measurement)
          .toSorted((a, b) => b.takenAt.localeCompare(a.takenAt)),
      ),
    );
  }),
  http.post(`${API}/modules/biometrics/metricValues`, async ({ request }) => {
    const body: unknown = await request.json();
    const metricId = field(body, "metricId");
    const from = field(body, "from");
    return ok(
      metricPointsOf(
        ...readings.filter(
          (reading) =>
            `modules.biometrics.${reading.measurement}` === metricId &&
            (from === undefined || reading.takenAt >= from),
        ),
      ),
    );
  }),
];
