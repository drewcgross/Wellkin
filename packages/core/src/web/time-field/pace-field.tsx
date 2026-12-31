import { type PaceBasis, paceDisplay, type PaceValue } from "../../units/pace.ts";
import type { UnitSystem } from "../../user/user.ts";
import { useText } from "../text/text.tsx";
import { paceAsTime, paceFromTime, spokenPace } from "./pace.ts";
import { TimeField, type TimeFieldProps } from "./time-field.tsx";
import { TimeKind } from "./time.ts";

export type PaceFieldProps = Omit<
  TimeFieldProps,
  "kind" | "value" | "onChange" | "unit" | "inWords" | "steps"
> & {
  /** The distance the pace is per. */
  basis: PaceBasis;
  unitSystem: UnitSystem;
  /** The saved pace, or `null` when empty. */
  value: PaceValue | null;
  /**
   * Called with each pace the user enters, in the canonical unit. Leaving the field without a
   * change calls nothing, so a pace saved in the other unit system is never rounded.
   */
  onChange: (value: PaceValue | null) => void;
};

/**
 * A time field for a pace or a range of them, in the colon form with its unit outside the box
 * (`5:30–6:00` min/km). It types and tidies as every time field does.
 */
export function PaceField({ basis, unitSystem, value, onChange, ...field }: PaceFieldProps) {
  const text = useText();
  const display = paceDisplay(basis, unitSystem);
  return (
    <TimeField
      {...field}
      kind={TimeKind.Pace}
      value={paceAsTime(value, display)}
      onChange={(time) => onChange(paceFromTime(time, display))}
      unit={display.symbol}
      inWords={(time) => spokenPace(paceFromTime(time, display), display, text)}
    />
  );
}
