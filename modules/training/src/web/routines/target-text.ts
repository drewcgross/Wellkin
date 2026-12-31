import {
  convertQuantity,
  formatQuantity,
  type PaceBasis,
  paceDisplay,
  type Quantity,
  quantityDisplay,
  type QuantityDisplay,
  roundToStep,
  type UnitSystem,
} from "@wellkin/core";
import { formatPace, formatTime, TimeKind } from "@wellkin/core/web";
import { distanceDisplay } from "../../routine/distance-display.ts";
import type { AdoptedMeaning } from "../../routine/routine-document.ts";
import { type TargetField, TargetKind, type Targets } from "../../routine/targets.ts";
import { FieldValueType, performanceFieldOf } from "../../vocabulary/performance-fields.ts";
import type { Say } from "../training-text.ts";

// A routine's targets in words: one line under an exercise ("5 reps · 80 kg · 2 RIR"), or one
// cell of its table of sets, whose heading already says the field and, for a load, the unit.

/** What decides how an exercise's targets read, beside the targets. */
export interface TargetContext {
  distanceScale: AdoptedMeaning["distanceScale"];
  /** The distance the exercise's pace is per. */
  paceBasis: PaceBasis;
  /** Whether the exercise is in a series, where a distance is a track repeat. */
  inSeries: boolean;
  unitSystem: UnitSystem;
  text: Parameters<typeof formatTime>[2];
}

/** The order values read in on one line, how far or how long first. */
const LINE_ORDER = [
  "distance",
  "hold",
  "duration",
  "repetitions",
  "load",
  "assistance",
  "setting",
  "pace",
  "reps-in-reserve",
] as const satisfies readonly TargetField[];

const SEPARATOR = " · ";

/** `value` kept on one line: with its unit, and a range in one piece, which a dash would let wrap. */
export const unbroken = (value: string) =>
  value.replaceAll(" ", "\u00a0").replaceAll("–", "\u2060–\u2060");

/** `text` without what `unbroken` puts in it. */
export const plain = (text: string) => text.replaceAll("\u00a0", " ").replaceAll("\u2060", "");

/** The unit loads are shown in, and how. */
export function loadDisplay(unitSystem: UnitSystem): QuantityDisplay {
  const load = performanceFieldOf("load");
  if (load?.valueType !== FieldValueType.Quantity || !("dimension" in load.display)) {
    throw new Error("Load is a quantity with one display");
  }
  return quantityDisplay(load.display, unitSystem);
}

/** Every target `targets` states, on one line; empty when it states none. */
export const targetsText = (targets: Targets, context: TargetContext): string =>
  LINE_ORDER.flatMap((field) => {
    const value = lineValue(targets, field, context);
    if (value === null) return [];
    // A setting is the user's own words, so it may wrap.
    return field === "setting" ? value : unbroken(value);
  }).join(SEPARATOR);

/** The target for `field` as its column shows it, or null when none is stated. */
export function targetCell(
  targets: Targets,
  field: TargetField,
  context: TargetContext,
): string | null {
  const cell = cellValue(targets, field, context);
  return cell === null || field === "setting" ? cell : unbroken(cell);
}

function cellValue(targets: Targets, field: TargetField, context: TargetContext): string | null {
  const say = sayOf(context);
  const failure = failureText(targets, field, context);
  if (failure !== null) return failure;
  if (field === "repetitions") return numbers(amountOf(targets.repetitions), say);
  if (field === "reps-in-reserve") return numbers(amountOf(targets["reps-in-reserve"]), say);
  if (field === "load") return loadNumbers(amountOf(targets.load), context);
  if (field === "assistance") return loadNumbers(amountOf(targets.assistance), context);
  return lineValue(targets, field, context);
}

export const sayOf =
  ({ text }: Pick<TargetContext, "text">): Say =>
  (descriptor) =>
    text(descriptor);

/** A fixed value is a range whose ends are one value. */
interface Amount<Q extends Quantity = Quantity> {
  low: Q;
  high: Q | null;
}

type AmountTarget<Q extends Quantity> =
  | { kind: "fixed"; value: Q }
  | { kind: "range"; low: Q; high: Q }
  | { kind: "to_failure" };

function amountOf<Q extends Quantity>(target: AmountTarget<Q> | undefined) {
  if (target === undefined || target.kind === TargetKind.ToFailure) return null;
  const amount: Amount<Q> =
    target.kind === TargetKind.Fixed
      ? { low: target.value, high: null }
      : { low: target.low, high: target.high };
  return amount;
}

function failureText(targets: Targets, field: TargetField, context: TargetContext) {
  const target = targets[field];
  return target?.kind === TargetKind.ToFailure
    ? sayOf(context)({ key: "modules.training.routines.value.toFailure" })
    : null;
}

function lineValue(targets: Targets, field: TargetField, context: TargetContext): string | null {
  const failure = failureText(targets, field, context);
  if (failure !== null) return failure;
  if (field === "setting") return targets.setting?.text ?? null;
  return AMOUNT_TEXT[field](targets, context, sayOf(context));
}

const timeText =
  (field: "hold" | "duration"): AmountText =>
  (targets, { text }) => {
    const time = spanOf(targets[field]);
    return time && formatTime(time, TimeKind.Minutes, text);
  };

type AmountText = (targets: Targets, context: TargetContext, say: Say) => string | null;

/** How each field's amount reads on a line, with its unit; null when it has none. */
const AMOUNT_TEXT: Record<Exclude<TargetField, "setting">, AmountText> = {
  repetitions: (targets, _, say) => {
    const amount = amountOf(targets.repetitions);
    if (amount === null) return null;
    const { low, high } = amount;
    return high === null
      ? say({ key: "modules.training.routines.value.reps", values: { count: low.value } })
      : say({
          key: "modules.training.routines.value.repsRange",
          values: { low: String(low.value), high: String(high.value) },
        });
  },
  "reps-in-reserve": (targets, _, say) => {
    const value = numbers(amountOf(targets["reps-in-reserve"]), say);
    return value && say({ key: "modules.training.routines.value.inReserve", values: { value } });
  },
  load: (targets, { unitSystem }, say) =>
    measured(amountOf(targets.load), loadDisplay(unitSystem), say),
  assistance: (targets, { unitSystem }, say) => {
    const load = measured(amountOf(targets.assistance), loadDisplay(unitSystem), say);
    return load && say({ key: "modules.training.routines.value.assistance", values: { load } });
  },
  distance: (targets, context, say) =>
    measured(amountOf(targets.distance), distanceDisplay(context, context), say),
  hold: timeText("hold"),
  duration: timeText("duration"),
  pace: (targets, { paceBasis, unitSystem, text }) => {
    const pace = spanOf(targets.pace);
    return pace && formatPace(pace, paceDisplay(paceBasis, unitSystem), text);
  },
};

/** What `target` states as Core's formatters take it: one value, or the ends of a range. */
export function spanOf<Q extends Quantity>(target: AmountTarget<Q> | undefined) {
  const amount = amountOf(target);
  if (amount === null) return null;
  const { low, high } = amount;
  return high === null ? low : { low, high };
}

/** From `low` to `high`, as they read, or the one when both read the same. */
export const rangeOf = (low: string, high: string, context: Pick<TargetContext, "text">) =>
  low === high ? low : rangeText(low, high, sayOf(context));

const rangeText = (low: string, high: string, say: Say) =>
  say({ key: "modules.training.routines.value.range", values: { low, high } });

/** Bare numbers, for reps and reps in reserve. */
function numbers(amount: Amount | null, say: Say): string | null {
  if (amount === null) return null;
  const low = String(amount.low.value);
  return amount.high === null ? low : rangeText(low, String(amount.high.value), say);
}

/** A load's numbers, whose heading says the unit. */
function loadNumbers(amount: Amount<Quantity<"kg">> | null, context: TargetContext) {
  if (amount === null) return null;
  const { parts } = loadDisplay(context.unitSystem);
  const low = parts(amount.low).number;
  return amount.high === null ? low : rangeText(low, parts(amount.high).number, sayOf(context));
}

/** An amount in `display`'s unit, said once, with no more decimals than it needs. */
function measured(
  amount: Amount<Quantity<"kg" | "m">> | null,
  display: QuantityDisplay,
  say: Say,
): string | null {
  if (amount === null) return null;
  const [low = "", high] = [amount.low, ...(amount.high ? [amount.high] : [])].map((quantity) => {
    const shown = convertQuantity(quantity, display.unit);
    return formatQuantity(shown, stepNeeded(shown.value, display.step));
  });
  if (high === undefined) return low;
  // "1–1.5 km": the unit once, after the higher end.
  return rangeText(numberOf(low), high, say);
}

/** The number of a formatted quantity ("1.5 km"), without its unit. */
export const numberOf = (formatted: string) => formatted.split(/[\s\u00a0]/)[0] ?? formatted;

/** The coarsest step that still shows `value` as `finest` does: 1 km, but 1.25 km. */
const stepNeeded = (value: number, finest: number): number =>
  [1, 0.1].find(
    (step) => step > finest && roundToStep(value, step) === roundToStep(value, finest),
  ) ?? finest;
