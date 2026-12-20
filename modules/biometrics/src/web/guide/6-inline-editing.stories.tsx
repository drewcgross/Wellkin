// UI_COMPOSITION_BEHAVIOUR.md section 6, Inline editing, illustrated for the companion in
// docs/reference/ui-composition: correcting a reading in a measurement's readings. Each story is
// one image: its play leaves the screen as shot.
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ClientProvider, createClient } from "@wellkin/client";
import { coreCatalogue, createTextRenderer } from "@wellkin/core";
import { Button, FormField, TextProvider } from "@wellkin/core/web";
import { HttpResponse, http } from "msw";
import type { ReactNode } from "react";
import { expect, screen, userEvent, within } from "storybook/test";
import preview from "../../../../../.storybook/preview.tsx";
import { StoryFormats } from "../../../../../.storybook/date-time-formats.ts";
import { StoryTimeZone } from "../../../../../.storybook/time-zones.ts";
import { biometricsMessages } from "../../../messages.ts";
import { measurementList, readingOf, readingPage } from "../../../seed.ts";
import { isRecorded, measurementName } from "../display.ts";
import { ReadingsTable } from "../readings-table.tsx";

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...biometricsMessages } });

// London, at UTC in winter, so a reading's date and time read as they are written below.
const prefs = {
  unitSystem: "metric",
  timeZone: StoryTimeZone.London,
  ...StoryFormats.Default,
} as const;

const weight = (() => {
  const measurement = measurementList()
    .items.filter(isRecorded)
    .find(({ id }) => id === "weight");
  if (!measurement) throw new Error("The catalogue has no weight measurement");
  return measurement;
})();

// Ada's weight on four mornings, each on its own day, so each reads without a time. Mirrors
// `weightReadings` in apps/web's guide/weight.fixtures.ts, which a module can't import.
const readings = [
  readingOf("weight", 81.6, "2026-02-28T07:30:00.000Z", { note: "After a run" }),
  readingOf("weight", 82.1, "2026-02-21T07:30:00.000Z"),
  readingOf("weight", 82.9, "2026-02-14T07:30:00.000Z"),
  readingOf("weight", 83.4, "2026-02-07T07:30:00.000Z"),
];

/** A measurement's readings as its page shows them, under the measurement's name. */
function Readings({ children }: { children?: ReactNode }) {
  return (
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ClientProvider client={createClient()}>
        <TextProvider render={renderText}>
          <div className="flex max-w-3xl flex-col gap-4 p-6">
            <h2 className="text-text-strong text-3xl">Weight</h2>
            {children ?? <ReadingsTable measurement={weight} prefs={prefs} />}
          </div>
        </TextProvider>
      </ClientProvider>
    </QueryClientProvider>
  );
}

const meta = preview.meta({
  title: "Guide/6 Interaction patterns/Inline editing",
  component: Readings,
  beforeEach: ({ msw }) => {
    msw.use(
      http.post("/api/capabilities/modules/biometrics/listReadings", () =>
        HttpResponse.json({ ok: true, value: readingPage(...readings) }),
      ),
    );
  },
});

/**
 * One reading in edit: Correct turns it into its fields in place, filled with what was shown, with
 * Save and Cancel beside them. The other readings stay as they were.
 */
export const Correct = meta.story({
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: /^Actions for 81\.6 kg / }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Correct" }));
    const form = await canvas.findByRole("form", { name: "Correct reading" });
    await expect(within(form).getByRole("textbox", { name: "Weight" })).toHaveValue("81.6");
    await expect(within(form).getByRole("textbox", { name: "Note (optional)" })).toHaveValue(
      "After a run",
    );
    await expect(within(form).getByRole("button", { name: "Save" })).toBeVisible();
    await expect(within(form).getByRole("button", { name: "Cancel" })).toBeVisible();
    for (const value of ["82.1", "82.9", "83.4"]) {
      await expect(
        canvas.getByRole("button", { name: new RegExp(`^Actions for ${value} kg `) }),
      ).toBeVisible();
    }
  },
});

/**
 * One reading's fields as its inline edit shows them, with Save and Cancel. A group, not a form:
 * forms named alike would fail the accessibility check, though what is drawn is the same.
 */
function ReadingInEdit({ reading, date }: { reading: (typeof readings)[number]; date: string }) {
  return (
    <div role="group" aria-label={`Reading on ${date}`} className="card flex flex-col gap-4 p-4">
      <div className="flex flex-wrap items-start gap-3">
        <FormField
          className="w-40"
          label={measurementName(weight)}
          unit="kg"
          inputMode="decimal"
          defaultValue={String(reading.value.value)}
        />
        <FormField
          type="date"
          className="w-44"
          label={{ key: "modules.biometrics.edit.date" }}
          defaultValue={reading.takenAt.slice(0, 10)}
        />
        <FormField
          type="time"
          className="w-36"
          label={{ key: "modules.biometrics.edit.time" }}
          defaultValue={reading.takenAt.slice(11, 16)}
        />
      </div>
      <FormField
        label={{ key: "modules.biometrics.edit.note" }}
        defaultValue={reading.note ?? ""}
      />
      <div className="flex flex-wrap gap-2">
        <Button>Save</Button>
        <Button variant="secondary">Cancel</Button>
      </div>
    </div>
  );
}

const dates = ["Feb 28", "Feb 21", "Feb 14", "Feb 7"];

/** Every reading open in edit at once, as a list that doesn't keep to one item would show it. */
function AllInEdit() {
  return (
    <section aria-labelledby="readings" className="flex flex-col gap-4">
      <h3 id="readings" className="text-text-strong text-xl">
        Readings
      </h3>
      <div className="card flex flex-col gap-2 px-4 py-4">
        {readings.map((reading, index) => (
          <ReadingInEdit key={reading.id} reading={reading} date={dates[index] ?? ""} />
        ))}
      </div>
    </section>
  );
}

/**
 * Avoid: several items in edit at once. Each reading's Save keeps only its own fields, so it's
 * unclear what a save keeps, and the readings themselves can no longer be read at a glance.
 */
export const AvoidSeveralItemsInEdit = meta.story({
  args: { children: <AllInEdit /> },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("group", { name: /^Reading on / })).toHaveLength(4);
    await expect(canvas.getAllByRole("button", { name: "Save" })).toHaveLength(4);
    await expect(
      canvas
        .getAllByRole("textbox", { name: "Weight" })
        .map((field) => field.getAttribute("value")),
    ).toEqual(["81.6", "82.1", "82.9", "83.4"]);
  },
});
