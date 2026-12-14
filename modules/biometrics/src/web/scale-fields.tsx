import type { DescriptorOf } from "@wellkin/core";
import { type FieldErrors, FormField, useText } from "@wellkin/core/web";
import type { BiometricsMessages } from "../../messages.ts";
import type { MeasureDraft } from "./measure-draft.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type ScaleDraft = Pick<MeasureDraft, "min" | "max" | "lowLabel" | "highLabel">;

interface ScaleFieldsProps {
  draft: ScaleDraft;
  errors: FieldErrors;
  /** Shown under the bounds, e.g. what changing them does. */
  boundsHint?: BiometricsText | undefined;
  onChange: (change: Partial<ScaleDraft>) => void;
}

/** A custom scale's whole-number bounds and the optional labels saying what each end means. */
export function ScaleFields({ draft, errors, boundsHint, onChange }: ScaleFieldsProps) {
  const text = useText();
  const hint: BiometricsText = { key: "modules.biometrics.customMeasure.labelHint" };
  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-2 font-semibold">
        {text({ key: "modules.biometrics.customMeasure.scale" } satisfies BiometricsText)}
      </legend>
      <div className="flex flex-wrap gap-4">
        <FormField
          className="w-36"
          label={{ key: "modules.biometrics.customMeasure.scaleMin" } satisfies BiometricsText}
          inputMode="numeric"
          autoComplete="off"
          value={draft.min}
          error={errors["scale.min"]}
          onChange={(event) => onChange({ min: event.target.value })}
        />
        <FormField
          className="w-36"
          label={{ key: "modules.biometrics.customMeasure.scaleMax" } satisfies BiometricsText}
          inputMode="numeric"
          autoComplete="off"
          value={draft.max}
          error={errors["scale.max"]}
          onChange={(event) => onChange({ max: event.target.value })}
        />
      </div>
      {boundsHint && <p className="text-text-muted text-sm">{text(boundsHint)}</p>}
      <FormField
        label={{ key: "modules.biometrics.customMeasure.lowLabel" } satisfies BiometricsText}
        hint={hint}
        value={draft.lowLabel}
        error={errors["scale.lowLabel"]}
        onChange={(event) => onChange({ lowLabel: event.target.value })}
      />
      <FormField
        label={{ key: "modules.biometrics.customMeasure.highLabel" } satisfies BiometricsText}
        hint={hint}
        value={draft.highLabel}
        error={errors["scale.highLabel"]}
        onChange={(event) => onChange({ highLabel: event.target.value })}
      />
    </fieldset>
  );
}
