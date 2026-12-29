/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). Board 50's display table: each kind of time in the three field looks, the
// table and inline looks underlined, the middle outlined.
import { useState } from "react";
import { TimeField } from "./fields.tsx";
import { tidyTime } from "./time.ts";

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
    <div className="bg-bg text-text min-h-dvh px-12 py-10">
      <h1 className="font-heading text-text-strong text-4xl font-bold">
        Times, in every field look
      </h1>
      <p className="text-text-muted mt-2 max-w-[60ch]">
        One field holds the whole time. Minutes past an hour stay minutes in fields; only estimates
        use hours. A range runs short to long with an en dash and no spaces.
      </p>
      <h2 className="font-heading text-text-strong mt-10 text-2xl font-bold">Display</h2>
      <table className="mt-4 w-full max-w-[1120px] border-collapse">
        <thead>
          <tr className="border-border border-b">
            {["Value", "Shown", ...LOOKS.map(([l]) => l)].map((h) => (
              <th
                key={h}
                scope="col"
                className="text-text-muted pb-2 text-left text-sm font-semibold"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map(([label, value], r) => (
            <tr key={label} className="border-border border-b">
              <th scope="row" className="max-w-[16rem] py-3 pr-4 text-left font-semibold">
                {label}
              </th>
              <td className="py-3 pr-4 tabular-nums">{tidyTime(value) || "–"}</td>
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
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
