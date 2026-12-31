import { CANONICAL_PACE_UNIT, userText } from "@wellkin/core";
import { z } from "zod";
import { DISTANCE_FIELD } from "../vocabulary/performance-fields.ts";

// What a routine states as a target (glossary): the aim of one set, of one round of a series, or
// of a break. Values are in each performance field's canonical unit, whatever the author typed.
// A target that isn't stated is absent, never zero.

/** The kinds a target takes. Each value is stored as written here, so it never changes. */
export const TargetKind = {
  Fixed: "fixed",
  /** A closed range, `low` below `high`. */
  Range: "range",
  /** To failure (glossary): only for repetitions and a hold. */
  ToFailure: "to_failure",
  /** A setting, as the machine or band labels it. */
  Text: "text",
} as const;
export type TargetKind = (typeof TargetKind)[keyof typeof TargetKind];

export const SETTING_MAX = 50;

const quantity = <const Unit extends string>(unit: Unit) =>
  z.strictObject({ value: z.number(), unit: z.literal(unit) });

const amountKinds = <const Unit extends string>(unit: Unit) =>
  [
    z.strictObject({ kind: z.literal(TargetKind.Fixed), value: quantity(unit) }),
    z.strictObject({
      kind: z.literal(TargetKind.Range),
      low: quantity(unit),
      high: quantity(unit),
    }),
  ] as const;

const amount = <const Unit extends string>(unit: Unit) =>
  z.discriminatedUnion("kind", amountKinds(unit));

const amountOrFailure = <const Unit extends string>(unit: Unit) =>
  z.discriminatedUnion("kind", [
    ...amountKinds(unit),
    z.strictObject({ kind: z.literal(TargetKind.ToFailure) }),
  ]);

/** A length of time as a target: a break's, a warm-up's or a recovery's. */
export const timeTarget = amount("ms");
export type TimeTarget = z.infer<typeof timeTarget>;

/**
 * Targets by performance field id, in catalogue order, and `pace`, which no exercise records
 * (R-4). A key left out is a target not stated.
 */
export const targetFields = {
  repetitions: amountOrFailure("count").optional(),
  load: amount("kg").optional(),
  assistance: amount("kg").optional(),
  setting: z.strictObject({ kind: z.literal(TargetKind.Text), text: z.string() }).optional(),
  hold: amountOrFailure("ms").optional(),
  duration: amount("ms").optional(),
  distance: amount("m").optional(),
  pace: amount(CANONICAL_PACE_UNIT)
    .optional()
    .meta({ description: "Time per distance, stored per kilometer; `low` is the faster end." }),
  "reps-in-reserve": amount("scale:0-10").optional(),
};

const TARGETS =
  "What to aim for, by performance field id, plus `pace`. A field left out has no target, which is never zero.";

export const storedTargets = z.strictObject(targetFields).meta({ description: TARGETS });
export type Targets = z.infer<typeof storedTargets>;
export type TargetField = keyof Targets;
export type Target = NonNullable<Targets[TargetField]>;

/** Targets as they are sent: a blank setting is no target. */
export const targetsInput = z
  .strictObject({
    ...targetFields,
    setting: z
      .strictObject({ kind: z.literal(TargetKind.Text), text: userText({ max: SETTING_MAX }) })
      .optional(),
  })
  .transform(
    ({ setting, ...sent }): Targets =>
      setting?.text === undefined
        ? sent
        : { ...sent, setting: { kind: setting.kind, text: setting.text } },
  )
  .meta({ description: TARGETS });

/** The target fields in the order they are always shown: the catalogue's, pace after distance. */
export const TARGET_FIELDS = storedTargets.keyof().options;

/** Target of time per distance, beside the performance fields an exercise records. */
export const PACE_TARGET = "pace" satisfies TargetField;

/** Whether an exercise that records `performanceFields` records what a target of `field` aims at. */
export const isRecorded = (field: string, performanceFields: readonly string[]): boolean =>
  performanceFields.includes(field === PACE_TARGET ? DISTANCE_FIELD : field);

/** A target that states an amount: a fixed one, or a range. */
export type Amount = Extract<
  Target,
  { kind: typeof TargetKind.Fixed } | { kind: typeof TargetKind.Range }
>;

/** An amount's lowest and highest values: the same when it is fixed. */
export const endsOf = (target: Amount): { low: number; high: number } =>
  target.kind === TargetKind.Fixed
    ? { low: target.value.value, high: target.value.value }
    : { low: target.low.value, high: target.high.value };
