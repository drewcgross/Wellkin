import { coreCatalogue, createTextRenderer, PaceBasis, type PaceValue } from "@wellkin/core";
import {
  FieldLook,
  formatTime,
  PaceField,
  parseTime,
  spokenTime,
  stepTime,
  TextProvider,
  TimeField,
  TimeKind,
  type TimeValue,
  useText,
} from "@wellkin/core/web";
import { type ReactNode, useState } from "react";
import { expect, within } from "storybook/test";
import preview from "../../../../../../.storybook/preview.tsx";
import { trainingMessages } from "../../../../messages.ts";
import {
  kilograms,
  meters,
  minutes,
  seconds,
  secondsPerKilometer,
} from "../../../seed/routine-steps.ts";
import type { Targets } from "../../../routine/targets.ts";
import { useTrainingText } from "../../training-text.ts";
import { useBreakText } from "../break-text.ts";
import { estimateText } from "../estimate-text.ts";
import { DESKTOP, FRAME } from "../routines-page.fixtures.tsx";
import { useRunText } from "../run-text.ts";
import { type TargetContext, targetsText } from "../target-text.ts";

// How the editor reads and shows times, on one sheet, each value from the code that shows it.

const renderText = createTextRenderer({ bundled: { ...coreCatalogue, ...trainingMessages } });

const DISPLAY: readonly [label: string, typed: string][] = [
  ["Whole minutes", "5 min"],
  ["Not whole", "1:30"],
  ["Under a minute", "0:45"],
  ["Range, both ends whole", "2–3 min"],
  ["Range, an end not whole", "1:00–1:30"],
  ["Equal ends: one value", "2-2 min"],
  ["Past an hour, whole", "75 min"],
  ["Past an hour, not whole", "75:30"],
  ["One minute: never 1:00", "1 min"],
  ["Empty: a muted dash, never marked", ""],
  ["Invalid: stays as typed", "1:75"],
];
const LOOKS = [
  ["Table look", FieldLook.Table],
  ["Outlined look", FieldLook.Outlined],
  ["Inline look", FieldLook.Inline],
] as const;
const TYPING: readonly [field: string, kind: TimeKind, typed: readonly string[]][] = [
  [
    "Warm-up, cooldown, cardio outside a series",
    TimeKind.Minutes,
    ["5", "5-10", "1:30", "90", "75"],
  ],
  ["Timed hold", TimeKind.Seconds, ["45", "90", "1:30"]],
  [
    "Rest, recovery, cardio inside a series",
    TimeKind.Recovery,
    ["90", "2", "2-3", "30-45", "1:30-2", "3-2 min", "45 sec"],
  ],
];
const STEPS: readonly [from: string, direction: 1 | -1][] = [
  ["1:30", 1],
  ["1:30", -1],
  ["2–3 min", 1],
  ["0:15", -1],
  ["", 1],
];

/** The time `typed` is, or null for none; text that isn't one stays text. */
const read = (typed: string, kind: TimeKind = TimeKind.Recovery): TimeValue | null | string => {
  const entry = parseTime(typed, kind);
  return entry.kind === "time" ? entry.time : entry.kind === "empty" ? null : typed;
};

const HEADING = "font-heading text-text-strong mt-10 text-2xl font-bold";
const COLUMN = "text-text-muted pb-2 text-left text-sm font-semibold";

function Field({ label, look, typed }: { label: string; look: FieldLook; typed: string }) {
  const time = read(typed);
  const [value, setValue] = useState(typeof time === "string" ? null : time);
  return (
    <div role="group" aria-label={label}>
      <TimeField
        name={label}
        label={{ key: "modules.training.routines.column.recovery" }}
        labelHidden
        look={look}
        kind={TimeKind.Recovery}
        value={value}
        onChange={setValue}
        defaultInvalidText={typeof time === "string" ? time : undefined}
      />
    </div>
  );
}

function Pace() {
  const [value, setValue] = useState<PaceValue | null>({
    low: { value: 330_000, unit: "ms-per-km" },
    high: { value: 360_000, unit: "ms-per-km" },
  });
  return (
    <PaceField
      name="pace"
      label={{ key: "modules.training.routines.column.pace" }}
      basis={PaceBasis.KilometerOrMile}
      unitSystem="metric"
      value={value}
      onChange={setValue}
    />
  );
}

function Table({ headings, children }: { headings: readonly string[]; children: ReactNode }) {
  return (
    <table className="mt-3 w-full border-collapse">
      <thead>
        <tr className="border-border border-b">
          {headings.map((heading) => (
            <th key={heading} scope="col" className={COLUMN}>
              {heading}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}

function Elsewhere() {
  const text = useText();
  const say = useTrainingText();
  const breakText = useBreakText();
  const context: TargetContext = {
    unitSystem: "metric",
    paceBasis: PaceBasis.KilometerOrMile,
    distanceScale: "long",
    inSeries: false,
    text,
  };
  const runText = useRunText({ sets: [] }, context);
  const estimate = (targets: Targets) => estimateText(targets, context);
  const lines = [
    ["Set summary", runText({ count: 3, targets: { hold: seconds(45) } })],
    [
      "Set summary with load",
      runText({ count: 2, targets: { hold: seconds(45), load: kilograms(12.5) } }),
    ],
    [
      "Recovery, same each set",
      say({
        key: "modules.training.routines.sets.recovery",
        values: { time: breakText(minutes(2)) },
      }),
    ],
    ["Recovery, varies", say({ key: "modules.training.routines.sets.recoveryVaries" })],
    ["Pace", targetsText({ pace: secondsPerKilometer(360) }, context)],
    [
      "Estimate under an hour",
      estimate({ distance: meters(5000), pace: secondsPerKilometer(330, 360) }),
    ],
    [
      "Estimate from an hour",
      estimate({ distance: meters(12_500), pace: secondsPerKilometer(360) }),
    ],
  ];
  return (
    <dl className="mt-3 grid grid-cols-[280px_1fr] gap-x-6 gap-y-2">
      {lines.map(([term, line]) => (
        <div key={term} className="contents">
          <dt className="text-text-muted">{term}</dt>
          <dd className="font-semibold tabular-nums">{line}</dd>
        </div>
      ))}
    </dl>
  );
}

function Sheet() {
  const text = useText();
  const show = (time: ReturnType<typeof read>, kind: TimeKind = TimeKind.Recovery) =>
    typeof time === "string" ? time : formatTime(time, kind, text) || "–";
  return (
    <main className="mx-auto max-w-[1240px] px-8 py-12">
      <h1 className="font-heading text-text-strong text-4xl font-bold">
        Times, in every field look
      </h1>
      <p className="text-text-muted mt-2 max-w-[60ch]">
        One field holds the whole time. Minutes past an hour stay minutes in fields; only estimates
        use hours. A range runs short to long with an en dash and no spaces.
      </p>
      <h2 className={HEADING}>Display</h2>
      <Table headings={["Value", "Shown", ...LOOKS.map(([look]) => look), "Heard"]}>
        {DISPLAY.map(([label, typed]) => {
          const time = read(typed);
          return (
            <tr key={label} className="border-border border-b">
              <th scope="row" className="py-3 pr-4 text-left font-semibold">
                {label}
              </th>
              <td className="py-3 pr-4 tabular-nums">{show(time)}</td>
              {LOOKS.map(([name, look]) => (
                <td key={name} className="py-3 pr-4 align-top">
                  <Field label={`${label}, ${name}`} look={look} typed={typed} />
                </td>
              ))}
              <td className="text-text-muted py-3">
                {typeof time === "string" ? "" : spokenTime(time, text) || "Not set"}
              </td>
            </tr>
          );
        })}
      </Table>
      <h2 className={HEADING}>Typing</h2>
      <Table headings={["Field", "Typed, then tidied on leaving the field or Enter"]}>
        {TYPING.map(([field, kind, forms]) => (
          <tr key={field} className="border-border border-b">
            <th scope="row" className="py-3 pr-6 text-left font-semibold whitespace-nowrap">
              {field}
            </th>
            <td className="py-3">
              <ul className="flex flex-wrap gap-x-8 gap-y-2">
                {forms.map((typed) => (
                  <li key={typed} className="whitespace-nowrap">
                    <code className="text-sm">{typed}</code> →{" "}
                    <strong>{show(read(typed, kind), kind)}</strong>
                  </li>
                ))}
              </ul>
            </td>
          </tr>
        ))}
      </Table>
      <h2 className={HEADING}>Plus and minus: recovery between rounds only</h2>
      <ul className="mt-3 flex flex-wrap gap-x-12 gap-y-2 tabular-nums">
        {STEPS.map(([from, direction]) => {
          const time = read(from);
          return (
            <li key={`${from}${direction}`} className="whitespace-nowrap">
              {show(time)} {direction > 0 ? "+" : "−"} 15 s →{" "}
              <strong>{show(typeof time === "string" ? time : stepTime(time, direction))}</strong>
            </li>
          );
        })}
      </ul>
      <h2 className={HEADING}>Pace</h2>
      <div className="mt-3">
        <Pace />
      </div>
      <h2 className={HEADING}>Elsewhere</h2>
      <Elsewhere />
    </main>
  );
}

const meta = preview.meta({
  title: "Training/Routine editor/Times",
  component: Sheet,
  parameters: { ...FRAME, board: "50-times" },
  globals: DESKTOP,
  render: () => (
    <TextProvider render={renderText}>
      <Sheet />
    </TextProvider>
  ),
});

export const Times = meta.story({
  play: async ({ canvas }) => {
    for (const [label] of LOOKS) {
      const field = (row: string) =>
        within(canvas.getByRole("group", { name: `${row}, ${label}` })).getByRole("textbox");
      await expect(field("Equal ends: one value")).toHaveValue("2 min");
      await expect(field("Past an hour, not whole")).toHaveValue("75:30");
      await expect(field("Empty: a muted dash, never marked")).not.toBeInvalid();
      await expect(field("Invalid: stays as typed")).toHaveValue("1:75");
      await expect(field("Invalid: stays as typed")).toBeInvalid();
    }
    for (const line of [
      "3 × 0:45",
      /^2 × 0:45 · 12\.5.kg$/,
      /^Recovery 2.min between sets$/,
      "Recovery varies by set",
      /^6:00.min\/km$/,
      /^Estimated duration: 27:30\W*–\W*30:00$/,
      /^Estimated duration: 1.h.15.min$/,
    ]) {
      await expect(canvas.getByText(line)).toBeVisible();
    }
  },
});
