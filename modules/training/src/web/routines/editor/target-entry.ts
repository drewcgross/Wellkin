import { convertQuantity, type PaceValue, type QuantityDisplay, ValueRule } from "@wellkin/core";
import { isTimeRange, type TimeValue } from "@wellkin/core/web";
import { distanceDisplay } from "../../../routine/distance-display.ts";
import { ROUNDS_MAX, SETS_MAX } from "../../../routine/routine-document.ts";
import { SETTING_MAX, TargetKind, type TimeTarget } from "../../../routine/targets.ts";
import { performanceFieldOf } from "../../../vocabulary/performance-fields.ts";
import type { TrainingText } from "../../training-text.ts";
import { loadDisplay, type TargetContext } from "../target-text.ts";
import { type AmountRules, amountRule, parseAmount, shownLimits } from "./amount-text.ts";
import { isTooLong } from "./draft-readiness.ts";
import type { DraftTargets } from "./draft-steps.ts";
import { withTarget } from "./set-operations.ts";

// What a target's field takes: text in the unit shown, read into the target it is stored as.

/** What a field's text says, or why it can't be used. */
export type Entry<Value> = { value: Value } | { error: TrainingText };

/** The targets typed as a number or in words; a time has its own field. */
export type TypedField =
  | "repetitions"
  | "distance"
  | "load"
  | "assistance"
  | "setting"
  | "reps-in-reserve";

export interface TargetEntry {
  /** The unit its numbers are typed in; none for repetitions, which read as they are. */
  unit: string | undefined;
  /** Reads what was typed as a change to a set's targets. */
  read: (typed: string) => Entry<(targets: DraftTargets) => DraftTargets>;
}

const limitsText = (whole: boolean, { min, max }: AmountRules["limits"]): TrainingText => ({
  key: `modules.training.routines.editor.invalid.${whole ? "count" : "bounds"}`,
  values: { min: min.toLocaleString("en"), max: max.toLocaleString("en") },
});

function boundsOf(field: TypedField): AmountRules {
  const found = performanceFieldOf(field);
  if (found === undefined || !("limits" in found)) throw new Error(`${field} is not an amount`);
  return { limits: found.limits, whole: found.whole };
}

/** A number or a range typed in `shown`, kept in `unit`. */
function amount<const Unit extends "count" | "kg" | "m" | "scale:0-10">(
  field: TypedField,
  unit: Unit,
  shown: QuantityDisplay | null,
  symbol: string,
) {
  const bounds = boundsOf(field);
  const stored = (value: number) =>
    shown === null ? { value, unit } : convertQuantity({ value, unit: shown.unit }, unit);
  return (typed: string) => {
    const entry = parseAmount(typed, symbol);
    if (entry.kind === "empty") return { value: null };
    if (entry.kind === "unreadable") return { error: NOT_A_NUMBER[`${bounds.whole}`] };
    const low = stored(entry.low);
    const high = entry.high === null ? null : stored(entry.high);
    const rule = amountRule(high === null ? [low.value] : [low.value, high.value], bounds);
    if (rule === ValueRule.OutsideLimits) {
      const limits = shown === null ? bounds.limits : shownLimits(bounds.limits, unit, shown);
      return { error: limitsText(bounds.whole, limits) };
    }
    if (rule !== undefined) return { error: NOT_A_NUMBER[`${bounds.whole}`] };
    return {
      value:
        high === null
          ? { kind: TargetKind.Fixed, value: low }
          : { kind: TargetKind.Range, low, high },
    };
  };
}

const NOT_A_NUMBER = {
  true: { key: "modules.training.routines.editor.invalid.whole" },
  false: { key: "modules.training.routines.editor.invalid.number" },
} as const satisfies Record<string, TrainingText>;

/** `read`'s value as a change to a set's targets, through `put`. */
const changing =
  <Value>(
    read: (typed: string) => Entry<Value>,
    put: (targets: DraftTargets, value: Value) => DraftTargets,
  ): TargetEntry["read"] =>
  (typed) => {
    const entry = read(typed);
    return "error" in entry ? entry : { value: (targets) => put(targets, entry.value) };
  };

function readSetting(typed: string): Entry<DraftTargets["setting"] | null> {
  const text = typed.trim();
  if (isTooLong(text, SETTING_MAX)) return { error: tooLong(SETTING_MAX) };
  return { value: text === "" ? null : { kind: TargetKind.Text, text } };
}

export const tooLong = (max: number): TrainingText => ({
  key: "modules.training.routines.editor.invalid.tooLong",
  values: { max: max.toLocaleString("en") },
});

/** How `field` is typed, in the units `context` shows it in. */
export function targetEntry(
  field: TypedField,
  context: Pick<TargetContext, "unitSystem" | "distanceScale" | "inSeries">,
): TargetEntry {
  const load = loadDisplay(context.unitSystem);
  const distance = distanceDisplay(context, context);
  const entries: Record<TypedField, () => TargetEntry> = {
    repetitions: () => ({
      unit: undefined,
      read: changing(amount(field, "count", null, "reps"), (targets, value) =>
        withTarget(targets, "repetitions", value),
      ),
    }),
    distance: () => ({
      unit: distance.symbol,
      read: changing(amount(field, "m", distance, distance.symbol), (targets, value) =>
        withTarget(targets, "distance", value),
      ),
    }),
    "reps-in-reserve": () => ({
      unit: "RIR",
      read: changing(amount(field, "scale:0-10", null, "RIR"), (targets, value) =>
        withTarget(targets, "reps-in-reserve", value),
      ),
    }),
    load: () => ({
      unit: load.symbol,
      read: changing(amount(field, "kg", load, load.symbol), (targets, value) =>
        withTarget(targets, "load", value),
      ),
    }),
    assistance: () => ({
      unit: load.symbol,
      read: changing(amount(field, "kg", load, load.symbol), (targets, value) =>
        withTarget(targets, "assistance", value),
      ),
    }),
    setting: () => ({
      unit: undefined,
      read: changing(readSetting, (targets, value) => withTarget(targets, "setting", value)),
    }),
  };
  return entries[field]();
}

/** How many of something are typed: at least 1, at most `max`. */
const countEntry = (max: number) => {
  const rules: AmountRules = { limits: { min: 1, max }, whole: true };
  return {
    read: (typed: string): Entry<number> => {
      const entry = parseAmount(typed);
      return entry.kind === "amount" &&
        entry.high === null &&
        amountRule([entry.low], rules) === undefined
        ? { value: entry.low }
        : { error: limitsText(true, rules.limits) };
    },
  };
};

/** How the number of sets is typed. */
export const setsEntry = countEntry(SETS_MAX);

/** How the number of rounds of a series is typed. */
export const roundsEntry = countEntry(ROUNDS_MAX);

/** A time as its field takes it. */
export const timeValueOf = (
  target: TimeTarget | DraftTargets["hold"] | null | undefined,
): TimeValue | null =>
  target?.kind === TargetKind.Fixed
    ? target.value
    : target?.kind === TargetKind.Range
      ? { low: target.low, high: target.high }
      : null;

/** A field's time as it is stored. */
export const timeTargetOf = (time: TimeValue | null): TimeTarget | null =>
  time === null
    ? null
    : isTimeRange(time)
      ? { kind: TargetKind.Range, low: time.low, high: time.high }
      : { kind: TargetKind.Fixed, value: time };

/** A pace as its field takes it. */
export const paceValueOf = (target: DraftTargets["pace"]): PaceValue | null =>
  target === undefined
    ? null
    : target.kind === TargetKind.Fixed
      ? target.value
      : { low: target.low, high: target.high };

/** A field's pace as it is stored. */
export const paceTargetOf = (pace: PaceValue | null): NonNullable<DraftTargets["pace"]> | null =>
  pace === null
    ? null
    : "low" in pace
      ? { kind: TargetKind.Range, low: pace.low, high: pace.high }
      : { kind: TargetKind.Fixed, value: pace };
