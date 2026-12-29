/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). Sets (or rounds) one by one: a table on wide screens, a grid list on a phone.
import { ActionMenu, type ActionMenuItem } from "@wellkin/core/web";
import { MessageSquare } from "lucide-react";
import { Fragment, type ReactNode } from "react";
import { useEditorContext } from "./context.tsx";
import { paceUnit } from "./estimate.ts";
import { Choice, LongText, TextField, TimeField } from "./fields.tsx";
import type { Exercise, Prescription, SetTarget } from "./model.ts";
import { loadUnit, TARGETS } from "./prescription-fields.tsx";
import { fieldId } from "./readiness.ts";
import { t } from "./text.tsx";

export interface GridRow {
  id: string;
  /** "Warm-up 1", "Set 2", "Round 3". */
  label: string;
  /** Its phone form: "W1", "2". */
  short: string;
  warmUp?: boolean;
  p: Prescription;
  /** Recovery after it; undefined where a row has none (the last set, every round). */
  recovery?: string | undefined;
  note?: string | null;
  menu: ActionMenuItem[];
}

type Column = "target" | "load" | "rir" | "distance" | "pace";

function columns(exercise: Exercise): Column[] {
  if (exercise.cardio)
    return ["distance", ...(exercise.fields.includes("pace") ? (["pace"] as const) : [])];
  return [
    "target",
    ...(exercise.fields.includes("load") ? (["load"] as const) : []),
    ...(exercise.fields.includes("rir") ? (["rir"] as const) : []),
  ];
}

/** The target heading: Reps or Time when every set aims at it, Target when they differ (R-4). */
function targetHeading(rows: GridRow[]): "Reps" | "Time" | "Target" {
  const kinds = new Set(rows.map((r) => r.p.target).filter((k) => k !== "failure"));
  if (kinds.size === 1) return kinds.has("time") ? "Time" : "Reps";
  return "Target";
}

export function SetGrid({
  exercise,
  rows,
  first = "Set",
  onChange,
  onRecovery,
  onNote,
  onToggleNote,
  openNotes,
}: {
  exercise: Exercise;
  rows: GridRow[];
  first?: "Set" | "Round";
  onChange: (id: string, change: Partial<Prescription>) => void;
  onRecovery?: (id: string, recovery: string) => void;
  onNote?: (id: string, note: string) => void;
  onToggleNote?: (id: string) => void;
  openNotes?: string[];
}) {
  const { width, units } = useEditorContext();
  const cols = columns(exercise);
  const kg = loadUnit(units);
  const pace = paceUnit(exercise, units);
  const heading = targetHeading(rows);
  const mixed = heading === "Target";
  const hasRecovery = rows.some((r) => r.recovery !== undefined);
  const timed = rows.some((r) => r.p.target === "time");
  const head: Record<Column, ReactNode> = {
    target: heading,
    load:
      width === "tight" ? (
        <>
          Load
          <br />({kg})
        </>
      ) : (
        `Load (${kg})`
      ),
    rir: "RIR",
    distance: "Distance (m)",
    pace: `Pace / ${pace.label.replace("min/", "")}`,
  };
  const name: Record<Column, string> = {
    target: heading,
    load: `Load (${kg})`,
    rir: "RIR",
    distance: "Distance (m)",
    pace: `Pace per ${pace.label.replace("min/", "")}`,
  };

  const cell = (col: Column, row: GridRow, fill: boolean) => {
    const label = (n: string) => `${n}, ${row.label}`;
    const set = (change: Partial<Prescription>) => onChange(row.id, change);
    const id = fieldId(row.id, col);
    const common = { look: "line" as const, fill };
    switch (col) {
      case "target":
        if (row.p.target === "failure")
          return (
            <Choice<SetTarget>
              id={id}
              label={label("Target")}
              look="line"
              tight={width === "tight"}
              value="failure"
              options={TARGETS}
              onChange={(target) => set({ target })}
            />
          );
        return row.p.target === "time" ? (
          <TimeField
            {...common}
            id={fieldId(row.id, "time")}
            label={label("Time")}
            bare="seconds"
            value={row.p.time}
            onChange={(time) => set({ time })}
          />
        ) : (
          <TextField
            {...common}
            // With "reps" beside it, the field sizes to its value so the unit keeps a gap before
            // the next column; alone it fills its cell.
            fill={fill && !mixed}
            id={fieldId(row.id, "reps")}
            label={label("Reps")}
            chars={4}
            unit={mixed ? "reps" : undefined}
            inputMode="numeric"
            value={row.p.reps}
            onChange={(reps) => set({ reps })}
          />
        );
      case "load":
        return (
          <TextField
            {...common}
            id={id}
            label={label(name.load)}
            chars={5}
            inputMode="decimal"
            value={row.p.load}
            onChange={(load) => set({ load })}
          />
        );
      case "rir":
        return (
          <TextField
            {...common}
            id={id}
            label={label("RIR")}
            chars={2}
            inputMode="numeric"
            value={row.p.rir}
            onChange={(rir) => set({ rir })}
          />
        );
      case "distance":
        return (
          <TextField
            {...common}
            id={id}
            label={label(name.distance)}
            chars={4}
            inputMode="decimal"
            value={row.p.distance}
            onChange={(distance) => set({ distance })}
          />
        );
      case "pace":
        return (
          <TimeField
            {...common}
            id={id}
            label={label(name.pace)}
            bare="minutes"
            value={row.p.pace}
            onChange={(v) => set({ pace: v })}
          />
        );
    }
  };

  const recoveryField = (row: GridRow, fill = false) =>
    row.recovery === undefined ? null : (
      <TimeField
        id={fieldId(row.id, "recovery")}
        label={`Recovery after ${row.warmUp ? row.label.toLowerCase() : row.label.toLowerCase()}`}
        look="line"
        fill={fill}
        extraWidth={width === "tight" ? 8 : 0}
        value={row.recovery}
        onChange={(v) => onRecovery?.(row.id, v)}
      />
    );

  const noteButton = (row: GridRow) =>
    row.note !== null && row.note !== undefined ? (
      <button
        type="button"
        aria-label={`Note on ${row.label.toLowerCase()}`}
        aria-expanded={openNotes?.includes(row.id) ?? true}
        onClick={() => onToggleNote?.(row.id)}
        className="text-primary inline-flex size-11 items-center justify-center rounded-md"
      >
        <MessageSquare aria-hidden className="size-[18px]" />
      </button>
    ) : null;

  const noteField = (row: GridRow) =>
    row.note !== null && row.note !== undefined && (openNotes?.includes(row.id) ?? true) ? (
      <LongText
        id={fieldId(row.id, "note")}
        label={`${row.label} note`}
        value={row.note}
        onChange={(v) => onNote?.(row.id, v)}
      />
    ) : null;

  const menu = (row: GridRow) => (
    <ActionMenu label={t(`Actions for ${row.label.toLowerCase()}`)} items={row.menu} />
  );
  const lastWarm = rows.findLastIndex((r) => r.warmUp);

  if (width === "wide")
    return (
      <table className="w-full border-separate border-spacing-0">
        <thead>
          <tr>
            <th
              scope="col"
              className="text-text-muted pr-3 pb-1 pl-3 text-left text-sm font-semibold whitespace-nowrap"
            >
              {first}
            </th>
            {cols.map((c) => (
              <th
                key={c}
                scope="col"
                className="text-text-muted pr-4 pb-1 text-left text-sm font-semibold whitespace-nowrap"
              >
                {head[c]}
              </th>
            ))}
            {hasRecovery && (
              <th
                scope="col"
                className="text-text-muted pr-3 pb-1 text-left text-sm font-semibold whitespace-nowrap"
              >
                {exercise.cardio ? "Recovery" : "Recovery after set"}
              </th>
            )}
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <Fragment key={row.id}>
              <tr>
                <th scope="row" className="h-12 rounded-l-md px-3 text-left whitespace-nowrap">
                  <span
                    className={`inline-flex items-center gap-1 ${row.warmUp ? "text-text-muted font-semibold" : "text-text-strong font-bold"}`}
                  >
                    {row.label}
                    {noteButton(row)}
                  </span>
                </th>
                {cols.map((c) => (
                  <td key={c} className="pr-4 align-middle">
                    {cell(c, row, false)}
                  </td>
                ))}
                {hasRecovery && <td className="pr-3">{recoveryField(row)}</td>}
                <td className="rounded-r-md p-0 text-right">{menu(row)}</td>
              </tr>
              {noteField(row) && (
                <tr>
                  <td />
                  <td colSpan={cols.length + (hasRecovery ? 2 : 1)} className="pr-2 pb-2">
                    {noteField(row)}
                  </td>
                </tr>
              )}
              {i === lastWarm && i < rows.length - 1 && (
                <tr aria-hidden>
                  <td colSpan={cols.length + 3} className="py-1">
                    <div className="border-border border-t" />
                  </td>
                </tr>
              )}
            </Fragment>
          ))}
        </tbody>
      </table>
    );

  const tight = width === "tight";
  const firstCol = first === "Round" ? "52px" : tight ? "28px" : "32px";
  const track: Record<Column, string> = {
    target: timed ? "calc(11ch + 14px)" : tight ? "minmax(84px, 1fr)" : "minmax(96px, 1fr)",
    load: tight ? "44px" : "68px",
    rir: "36px",
    distance: "minmax(0, 1fr)",
    pace: "minmax(0, 1.4fr)",
  };
  const template = [firstCol, ...cols.map((c) => track[c]), "44px"].join(" ");
  return (
    <div>
      <div
        aria-hidden
        className="grid items-end gap-x-1 pb-1"
        style={{ gridTemplateColumns: template }}
      >
        <span className="text-text-muted text-sm leading-tight font-semibold whitespace-nowrap">
          {first}
        </span>
        {cols.map((c) => (
          <span
            key={c}
            className="text-text-muted pl-1.5 text-sm leading-tight font-semibold whitespace-nowrap"
          >
            {head[c]}
          </span>
        ))}
        <span />
      </div>
      <ul className="flex flex-col">
        {rows.map((row, i) => (
          <li
            key={row.id}
            className={`px-1 ${i === lastWarm + 1 && lastWarm >= 0 ? "border-border mt-2 border-t pt-2" : ""}`}
          >
            <div className="grid items-center gap-x-1" style={{ gridTemplateColumns: template }}>
              <span
                className={`inline-flex min-h-11 items-center ${row.warmUp ? "text-text-muted font-semibold" : "text-text-strong font-bold"}`}
              >
                <span aria-hidden>{row.short}</span>
                <span className="sr-only">{row.label}</span>
              </span>
              {cols.map((c) => (
                <div key={c} className="min-w-0">
                  {cell(c, row, true)}
                </div>
              ))}
              <div className="shrink-0">{menu(row)}</div>
            </div>
            {noteField(row) && (
              <div className="pb-2" style={{ paddingLeft: firstCol }}>
                {noteField(row)}
              </div>
            )}
            {row.recovery !== undefined && (
              <div className="text-text-muted flex items-center gap-2 pl-9 text-sm">
                <span aria-hidden>↳</span>
                <span aria-hidden>Recovery</span>
                <div className="text-sm">{recoveryField(row)}</div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
