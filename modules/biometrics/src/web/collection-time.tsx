import { Button, type FieldErrors, FormField } from "@wellkin/core/web";
import { useId, useRef } from "react";
import { type BiometricsText, useBiometricsText } from "./biometrics-text.ts";
import type { Draft } from "./recording-draft.ts";

type CollectedAt = Pick<Draft, "setWhen" | "date" | "time">;

export interface CollectionTimeProps {
  value: CollectedAt;
  /** Shown on the date field. */
  error: FieldErrors[string];
  onChange: (change: Partial<CollectedAt>) => void;
}

/**
 * When a recording was taken, under "When": "Now", with Change at the end. Change reveals a
 * required date and an optional time; Use now goes back, keeping what was typed should the user
 * change it again.
 */
export function CollectionTime({ value, error, onChange }: CollectionTimeProps) {
  const say = useBiometricsText();
  const id = useId();
  // Set by Change, so the date field takes focus once it renders.
  const focusDate = useRef(false);

  const heading = (
    <p id={`${id}-label`} className="text-text-muted text-sm">
      {say({ key: "modules.biometrics.sheet.when" })}
    </p>
  );

  return (
    <div role="group" aria-labelledby={`${id}-label`} className="bg-bg rounded-lg px-4 py-2">
      {value.setWhen ? (
        <div className="flex flex-col gap-2">
          {heading}
          <div className="flex flex-wrap gap-3">
            <FormField
              ref={(input) => {
                if (input && focusDate.current) {
                  focusDate.current = false;
                  input.focus();
                }
              }}
              type="date"
              required
              className="w-48"
              label={{ key: "modules.biometrics.fields.date" } satisfies BiometricsText}
              value={value.date}
              error={error}
              onChange={(event) => onChange({ date: event.target.value })}
            />
            <FormField
              type="time"
              className="w-40"
              label={{ key: "modules.biometrics.fields.time" } satisfies BiometricsText}
              value={value.time}
              onChange={(event) => onChange({ time: event.target.value })}
            />
          </div>
          <div>
            <Button variant="link" onClick={() => onChange({ setWhen: false })}>
              {say({ key: "modules.biometrics.sheet.useNow" })}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <div>
            {heading}
            <p className="text-text-strong font-semibold">
              {say({ key: "modules.biometrics.sheet.now" })}
            </p>
          </div>
          <Button
            variant="link"
            aria-expanded={false}
            onClick={() => {
              focusDate.current = true;
              onChange({ setWhen: true });
            }}
          >
            {say({ key: "modules.biometrics.sheet.change" })}
          </Button>
        </div>
      )}
    </div>
  );
}
