import { WORD_SPACE } from "./biometrics-text.ts";

export interface BigValueProps {
  /** The value's number, as formatted for the user ("81.6"). */
  number: string;
  /** Its unit symbol ("kg"); empty for a count or a scale. */
  unit: string;
}

/** A key value as the detail shows it: the number large, its unit smaller beside it. */
export function BigValue({ number, unit }: BigValueProps) {
  return (
    <p className="flex items-baseline gap-2 tabular-nums">
      <span className="text-text-strong text-5xl font-bold">{number}</span>
      {/* The space keeps the value whole for assistive technology and copying; the flex layout
          drops it. */}
      {unit && WORD_SPACE}
      {unit && <span className="text-text-muted text-xl font-semibold">{unit}</span>}
    </p>
  );
}
