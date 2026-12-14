import type { ScaleBounds } from "@wellkin/core";

// The rules a custom scale's definition keeps (spec #51 "Custom measures"), shared by the
// capabilities that enforce them and the form that checks them before a round trip.

export const SCALE_LABEL_MAX_LENGTH = 40;

/** The widest bound a custom scale may have, either way: far past any rating anyone makes. */
export const SCALE_BOUND_LIMIT = 1_000_000;

export const ScaleRule = { NotAboveMin: "not_above_min", TooLong: "too_long" } as const;
export type ScaleRule = (typeof ScaleRule)[keyof typeof ScaleRule];

/** A custom scale: whole numbers from `min` to `max` inclusive, each end optionally labelled. */
export interface CustomScale extends ScaleBounds {
  lowLabel: string | null;
  highLabel: string | null;
}

/** A scale as sent: labels may be left out, blank or padded. */
export interface ScaleDraft extends ScaleBounds {
  lowLabel?: string | null | undefined;
  highLabel?: string | null | undefined;
}

const label = (typed: string | null | undefined) => {
  const trimmed = typed?.trim() ?? "";
  return trimmed === "" ? null : trimmed;
};

/** As stored: labels trimmed, a blank one none. */
export const normalizeScale = ({ min, max, lowLabel, highLabel }: ScaleDraft): CustomScale => ({
  min,
  max,
  lowLabel: label(lowLabel),
  highLabel: label(highLabel),
});

const tooLong = (typed: string | null | undefined) =>
  Array.from(label(typed) ?? "").length > SCALE_LABEL_MAX_LENGTH;

/** Every rule `scale` breaks, by field, in field order; empty when it may be stored. */
export function scaleViolations(
  scale: ScaleDraft,
): { field: "max" | "lowLabel" | "highLabel"; rule: ScaleRule }[] {
  return [
    ...(scale.max > scale.min ? [] : [{ field: "max" as const, rule: ScaleRule.NotAboveMin }]),
    ...(tooLong(scale.lowLabel) ? [{ field: "lowLabel" as const, rule: ScaleRule.TooLong }] : []),
    ...(tooLong(scale.highLabel) ? [{ field: "highLabel" as const, rule: ScaleRule.TooLong }] : []),
  ];
}

/**
 * What changing `current` to `next` is (ADR 0007): new bounds make a new definition, so earlier
 * readings keep the scale they were rated on; new labels only reword the current one.
 */
export function scaleChanges(
  current: CustomScale,
  next: CustomScale,
): "bounds" | "labels" | "none" {
  if (current.min !== next.min || current.max !== next.max) return "bounds";
  return current.lowLabel === next.lowLabel && current.highLabel === next.highLabel
    ? "none"
    : "labels";
}
