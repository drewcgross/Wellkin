import type { DescriptorOf } from "@wellkin/core";
import { type FieldErrors, FormField, useText } from "@wellkin/core/web";
import type { BiometricsMessages } from "../../messages.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

export interface CollectedAt {
  /** Off: collected now. On: at `date` and the optional `time`. */
  setWhen: boolean;
  date: string;
  time: string;
}

export interface CollectedAtFieldsProps {
  value: CollectedAt;
  /** Shown on the date field. */
  error: FieldErrors[string];
  onChange: (change: Partial<CollectedAt>) => void;
}

/**
 * When a recording was collected: now, unless the user sets a date and an optional time. Shared
 * by the Quick log and the recording form.
 */
export function CollectedAtFields({ value, error, onChange }: CollectedAtFieldsProps) {
  const text = useText();
  return (
    <>
      <label className="flex min-h-11 items-center gap-2">
        <input
          type="checkbox"
          className="accent-primary size-4"
          checked={value.setWhen}
          onChange={(event) => onChange({ setWhen: event.target.checked })}
        />
        {text({
          key: value.setWhen
            ? "modules.biometrics.quickLog.setTime"
            : "modules.biometrics.quickLog.now",
        } satisfies BiometricsText)}
      </label>
      {value.setWhen && (
        <div className="flex flex-wrap gap-3">
          <FormField
            type="date"
            className="w-48"
            label={{ key: "modules.biometrics.quickLog.date" } satisfies BiometricsText}
            value={value.date}
            error={error}
            onChange={(event) => onChange({ date: event.target.value })}
          />
          <FormField
            type="time"
            className="w-40"
            label={{ key: "modules.biometrics.quickLog.time" } satisfies BiometricsText}
            value={value.time}
            onChange={(event) => onChange({ time: event.target.value })}
          />
        </div>
      )}
    </>
  );
}
