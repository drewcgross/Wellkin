import type { ScaleBounds } from "@wellkin/core";
import { useBiometricsText } from "./biometrics-text.ts";

/** A value as it is shown, and as a screen reader reads it; they differ only for a scale. */
export interface ValueWords {
  shown: string;
  spoken: string;
}

/**
 * Words a displayed value: on a scale, its number over the scale's top, "7 / 10", read aloud
 * "7 out of 10" (a screen reader would say "slash"); a quantity's "81.6 kg" is both. `formatted`
 * is the value, or a change in it ("+2"), as `quantityDisplay` writes it; `bounds` are the
 * display's, null for a quantity.
 */
export function useValueWords(): (formatted: string, bounds: ScaleBounds | null) => ValueWords {
  const say = useBiometricsText();
  return (formatted, bounds) => {
    if (!bounds) return { shown: formatted, spoken: formatted };
    const values = { value: formatted, max: String(bounds.max) };
    return {
      shown: say({ key: "modules.biometrics.scale.value", values }),
      spoken: say({ key: "modules.biometrics.scale.valueSpoken", values }),
    };
  };
}

/** Text shown as `words.shown` and read aloud as `words.spoken`. */
export function ValueText({ words }: { words: ValueWords }) {
  if (words.shown === words.spoken) return words.shown;
  return (
    <>
      <span aria-hidden>{words.shown}</span>
      <span className="sr-only">{words.spoken}</span>
    </>
  );
}
