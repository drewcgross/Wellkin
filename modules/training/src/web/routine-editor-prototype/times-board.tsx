/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). Board 50: each kind of time in the three field looks (the table and inline
// looks underlined, the middle outlined) and what a screen reader hears; then typing, plus and
// minus, pace, and times elsewhere. Every value on it comes from the editor's own code.
import { useState } from "react";
import { TimeField } from "./fields.tsx";
import { EX } from "./exercises.ts";
import { exerciseStep, workSet } from "./model.ts";
import { setsSummary } from "./summary.ts";
import {
  type BareNumber,
  formatEstimate,
  parseTime,
  speakTime,
  stepTime,
  tidyTime,
} from "./time.ts";

const ROWS: [label: string, value: string][] = [
  ["Whole minutes", "5 min"],
  ["Not whole", "1:30"],
  ["Under a minute", "0:45"],
  ["Range, both ends whole", "2–3 min"],
  ["Range, an end not whole", "1:00–1:30"],
  ["Equal ends: one value", "2 min"],
  ["Past an hour, whole", "75 min"],
  ["Past an hour, not whole", "75:30"],
  ["One minute: never 1:00", "1 min"],
  ["Empty: a muted dash, never marked", ""],
  ["Invalid: stays as typed", "1:75"],
];

const LOOKS = [
  ["Table look", "line"],
  ["Outlined look", "outlined"],
  ["Inline look", "line"],
] as const;

function Cell({
  id,
  label,
  look,
  initial,
}: {
  id: string;
  label: string;
  look: "line" | "outlined";
  initial: string;
}) {
  const [value, setValue] = useState(initial);
  return <TimeField id={id} label={label} look={look} value={value} onChange={setValue} />;
}

export function RoutineTimesPrototype() {
  return (
    <div className="bg-bg text-text min-h-dvh">
      <main className="mx-auto max-w-[1240px] px-8 py-12">
        <h1 className="font-heading text-text-strong text-4xl font-bold">
          Times, in every field look
        </h1>
        <p className="text-text-muted mt-2 max-w-[60ch]">
          One field holds the whole time. Minutes past an hour stay minutes in fields; only
          estimates use hours. A range runs short to long with an en dash and no spaces.
        </p>
        <h2 className="font-heading text-text-strong mt-10 text-2xl font-bold">Display</h2>
        <table className="mt-3 w-full border-collapse">
          <thead>
            <tr className="border-border border-b">
              {["Value", "Shown", ...LOOKS.map(([l]) => l), "Heard"].map((h) => (
                <th
                  key={h}
                  scope="col"
                  className={`text-text-muted pb-2 text-left text-sm font-semibold ${h === "Value" ? "w-[228px]" : ""}`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, value], r) => (
              <tr key={label} className="border-border border-b">
                <th scope="row" className="py-3 pr-4 text-left font-semibold">
                  {label}
                </th>
                <td className="py-3 pr-4 whitespace-nowrap tabular-nums">
                  <Spoken text={tidyTime(value)} />
                </td>
                {LOOKS.map(([look, kind], c) => (
                  <td key={look} className="py-3 pr-4 align-top">
                    <Cell
                      id={`time-${r}-${c}`}
                      label={`${label}, ${look.toLowerCase()}`}
                      look={kind}
                      initial={value}
                    />
                  </td>
                ))}
                <td className="text-text-muted py-3">{heard(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2 className="font-heading text-text-strong mt-10 text-2xl font-bold">Typing</h2>
        <table className="mt-3 w-full border-collapse">
          <thead>
            <tr className="border-border border-b">
              <th
                scope="col"
                className="text-text-muted w-[360px] pb-2 text-left text-sm font-semibold"
              >
                Field
              </th>
              <th scope="col" className="text-text-muted pb-2 text-left text-sm font-semibold">
                Typed, then tidied on leaving the field or Enter
              </th>
            </tr>
          </thead>
          <tbody>
            {TYPING.map(([field, bare, typed]) => (
              <tr key={field} className="border-border border-b">
                <th scope="row" className="py-3 pr-6 text-left font-semibold whitespace-nowrap">
                  {field}
                </th>
                <td className="py-3">
                  <ul className="flex flex-wrap gap-x-8 gap-y-2">
                    {typed.map((t) => (
                      <li key={t} className="whitespace-nowrap">
                        <code className="text-sm">{t}</code>
                        <span aria-hidden> → </span>
                        <span className="sr-only"> shows </span>
                        <strong>{tidyTime(t, bare)}</strong>
                      </li>
                    ))}
                  </ul>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <h2 className="font-heading text-text-strong mt-10 text-2xl font-bold">
          Plus and minus: recovery between rounds only
        </h2>
        <ul className="mt-3 flex flex-wrap gap-x-12 gap-y-2 tabular-nums">
          {STEPS.map(([from, by]) => (
            <li key={`${from}${by}`} className="whitespace-nowrap">
              <Spoken text={from} /> {by > 0 ? "+" : "−"} 15 s<span aria-hidden> → </span>
              <span className="sr-only"> becomes </span>
              <strong>
                <Spoken text={stepTime(from, by)} />
              </strong>
            </li>
          ))}
        </ul>

        <h2 className="font-heading text-text-strong mt-10 text-2xl font-bold">Pace</h2>
        <div className="mt-3">
          <PaceField />
        </div>

        <h2 className="font-heading text-text-strong mt-10 text-2xl font-bold">Elsewhere</h2>
        <dl className="mt-3 grid grid-cols-[280px_1fr] gap-x-6 gap-y-2">
          {elsewhere().map(([term, text]) => (
            <div key={term} className="contents">
              <dt className="text-text-muted">{term}</dt>
              <dd className="font-semibold tabular-nums">{text}</dd>
            </div>
          ))}
        </dl>
      </main>
    </div>
  );
}

/**
 * A time shown as text and read in words: "1 minute 45 seconds", "Not set" for "–", and text that
 * is not a time as typed.
 */
function Spoken({ text }: { text: string }) {
  const range = parseTime(text);
  return (
    <>
      <span aria-hidden>{text || "–"}</span>
      <span className="sr-only">{range ? speakTime(range) : text || "Not set"}</span>
    </>
  );
}

/** What a screen reader hears for a field's value: words, "Not set", or the text as typed. */
const heard = (value: string) => {
  const range = parseTime(value);
  return range ? speakTime(range) : range === undefined ? "Not set" : "";
};

const TYPING: [field: string, bare: BareNumber, typed: string[]][] = [
  ["Warm-up, cooldown, cardio outside a series", "minutes", ["5", "5-10", "1:30", "90", "75"]],
  ["Timed hold", "seconds", ["45", "90", "1:30"]],
  [
    "Rest, recovery, cardio inside a series",
    "split",
    ["90", "2", "2-3", "30-45", "1:30-2", "3-2 min", "45 sec"],
  ],
];

const STEPS: [from: string, by: 15 | -15][] = [
  ["1:30", 15],
  ["1:30", -15],
  ["2–3 min", 15],
  ["0:15", -15],
  ["", 15],
];

function PaceField() {
  const [value, setValue] = useState("5:30–6:00");
  return (
    <TimeField
      id="time-pace"
      label="Pace, outlined look"
      labelHidden={false}
      bare="pace"
      unit="min/km"
      chars={9}
      extraWidth={8}
      value={value}
      onChange={setValue}
    />
  );
}

/** The board's "Elsewhere" lines, each made by the code that shows it in the editor. */
function elsewhere(): [string, string][] {
  const held = (n: number, load = "") =>
    setsSummary(
      exerciseStep(EX.plank, {
        sets: Array.from({ length: n }, () => workSet({ target: "time", time: "0:45", load })),
      }),
    )[0]!;
  const recovery = (times: string[]) =>
    setsSummary(
      exerciseStep(EX.backSquat, {
        sets: [...times, ""].map((recovery) => workSet({ reps: "5", recovery })),
      }),
    ).find((l) => l.startsWith("Recovery"))!;
  const estimate = (text: string) => `Estimated duration: ${formatEstimate(parseTime(text)!)}`;
  return [
    ["Set summary", held(3)],
    ["Set summary with load", held(2, "12.5")],
    ["Recovery, same each set", recovery(["2 min", "2 min"])],
    ["Recovery, varies", recovery(["2 min", "3 min"])],
    ["Pace", `${tidyTime("6", "pace")} min/km`],
    ["Estimate under an hour", estimate("27:30-30:00")],
    ["Estimate from an hour", estimate("75 min")],
  ];
}
