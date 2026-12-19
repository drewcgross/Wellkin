import { formatQuantity, quantityParts } from "@wellkin/core";
import type { ChartScale } from "@wellkin/core/web";
import { type BiometricsText, useBiometricsText } from "./biometrics-text.ts";

interface ChangeLineProps {
  /** From `rangeSummary`: the latest minus the first, in the unit shown, rounded to its step. */
  difference: number;
  /** When the first reading compared was taken. */
  since: string;
  scale: Pick<ChartScale, "unit" | "step">;
  /** Writes `since` as the user reads dates. */
  date: (iso: string) => string;
  className?: string;
}

/**
 * The change since the first reading compared, in neutral words: no colour, no arrow. A change is a
 * difference, not a value out of a scale's top, so a scale's reads as a bare signed number. A
 * percentage's change is in percentage points, never "%", which would read as a relative change.
 */
export function ChangeLine({ difference, since, scale, date, className }: ChangeLineProps) {
  const say = useBiometricsText();
  // The date never splits across lines ("Sep" ending one, "26" starting the next).
  const values = { date: date(since).replaceAll(" ", "\u00a0") };
  const sign = difference > 0 ? "+" : "−";
  const amount = Math.abs(difference);
  let line: BiometricsText;
  if (difference === 0) {
    line = { key: "modules.biometrics.detail.noChange", values };
  } else if (scale.unit === "percent") {
    // The number alone: "points" names the unit.
    const { number: points } = quantityParts({ value: amount, unit: "percent" }, scale.step);
    line = {
      key: "modules.biometrics.detail.changePoints",
      values: { ...values, change: `${sign}${points}` },
    };
  } else {
    line = {
      key: "modules.biometrics.detail.change",
      values: {
        ...values,
        change: `${sign}${formatQuantity({ value: amount, unit: scale.unit }, scale.step)}`,
      },
    };
  }
  return <p className={`text-text-muted tabular-nums ${className ?? ""}`}>{say(line)}</p>;
}
