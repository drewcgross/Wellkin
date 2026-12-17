import type { CoreCatalogue, DescriptorOf } from "@wellkin/core";
import { useText } from "@wellkin/core/web";
import type { Capabilities } from "@wellkin/client";

export type UnitSystem = Capabilities["core.prefs.get"]["output"]["unitSystem"];

const OPTIONS = [
  {
    value: "metric",
    label: { key: "core.preferences.metric" },
    units: { key: "core.preferences.metricUnits" },
  },
  {
    value: "imperial",
    label: { key: "core.preferences.imperial" },
    units: { key: "core.preferences.imperialUnits" },
  },
] as const satisfies readonly {
  value: UnitSystem;
  label: DescriptorOf<CoreCatalogue>;
  units: DescriptorOf<CoreCatalogue>;
}[];

export interface UnitSystemFieldProps {
  /** The id of the heading that names the choice. */
  labelledBy: string;
  value: UnitSystem;
  onChange: (value: UnitSystem) => void;
}

/**
 * Metric or Imperial as radio cards, with what the choice does and does not change. Named by the
 * heading of the section it is.
 */
export function UnitSystemField({ labelledBy, value, onChange }: UnitSystemFieldProps) {
  const text = useText();
  const say = (descriptor: DescriptorOf<CoreCatalogue>) => text(descriptor);
  return (
    <fieldset aria-labelledby={labelledBy} className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            className="border-border-strong has-checked:border-primary has-checked:ring-primary flex min-w-40 cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 has-checked:ring-1"
          >
            <input
              type="radio"
              name="unit-system"
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              className="accent-primary size-4"
            />
            <span>
              <span className="block font-semibold">{say(option.label)}</span>
              <span className="text-text-muted block text-sm">{say(option.units)}</span>
            </span>
          </label>
        ))}
      </div>
      <p className="text-text-muted text-sm">{say({ key: "core.preferences.unitSystemNote" })}</p>
    </fieldset>
  );
}
