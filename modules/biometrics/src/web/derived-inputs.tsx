import { quantityDisplay } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import { Link } from "react-router";
import { type DerivedValue, type Measure, measureName } from "./display.ts";
import { measurePath } from "./paths.ts";
import { type Prefs, useBiometricsText } from "./biometrics-text.ts";

interface DerivedInputsProps {
  inputs: DerivedValue["inputs"];
  /** Every measurement, to name and format the inputs. */
  measures: readonly Measure[];
  prefs: Prefs;
  /** On one line, "Weight 75.4 kg · Height 178.0 cm", wrapping where narrow; else one per line. */
  inline?: boolean;
}

/**
 * The inputs a derived value is calculated from: each one's latest reading in the user's units,
 * or that it has none. Each input's name links to its measurement; the value stays beside the link,
 * as a link label holds no computed values.
 */
export function DerivedInputs({ inputs, measures, prefs, inline = false }: DerivedInputsProps) {
  const text = useText();
  const say = useBiometricsText();
  // Every input is a standard measurement, so listMeasures always has it; one it lacks is left out
  // rather than shown without its name or unit.
  const known = inputs.flatMap((input) => {
    const measure = measures.find(({ id }) => id === input.measure);
    return measure ? [{ ...input, measure }] : [];
  });
  return (
    <ul className={inline ? "flex flex-wrap gap-x-2" : "flex flex-col gap-1"}>
      {known.map(({ measure, value }, index) => (
        <li key={measure.id} className="tabular-nums">
          {/* Positioned, so it sits above a card's own link stretched over it. */}
          <Link
            to={measurePath(measure.id)}
            className="text-primary relative font-semibold underline"
          >
            {text(measureName(measure))}
          </Link>
          {value === null
            ? `: ${say({ key: "modules.biometrics.derived.inputMissing" })}`
            : ` ${quantityDisplay(measure, prefs.unitSystem).format(value)}`}
          {/* The separator trails its input, so a wrapped line never starts with one. */}
          {inline && index < known.length - 1 ? (
            <span aria-hidden className="ml-2">
              {"·"}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
