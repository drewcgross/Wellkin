import type { DescriptorOf } from "@wellkin/core";
import { type FieldErrors, FormField, useText } from "@wellkin/core/web";
import { useId, useRef } from "react";
import type { BiometricsMessages } from "../../messages.ts";
import type { Draft } from "./recording-draft.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;
type CollectedAt = Pick<Draft, "setWhen" | "date" | "time">;

export interface CollectionTimeProps {
  value: CollectedAt;
  /** Shown on the date field. */
  error: FieldErrors[string];
  onChange: (change: Partial<CollectedAt>) => void;
}

const LINK_BUTTON = "text-primary min-h-11 font-semibold underline underline-offset-4";

/**
 * When a recording was collected: "Now · Change". Change reveals a required date and an optional
 * time; Use now goes back, keeping what was typed should the user change it again.
 */
export function CollectionTime({ value, error, onChange }: CollectionTimeProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const id = useId();
  // Set by Change, so the date field takes focus once it renders.
  const focusDate = useRef(false);

  return (
    <div role="group" aria-labelledby={`${id}-label`} className="flex flex-col gap-2">
      <p id={`${id}-label`} className="font-semibold">
        {say({ key: "modules.biometrics.sheet.collected" })}
      </p>
      {value.setWhen ? (
        <>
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
          <div>
            <button
              type="button"
              className={LINK_BUTTON}
              onClick={() => onChange({ setWhen: false })}
            >
              {say({ key: "modules.biometrics.sheet.useNow" })}
            </button>
          </div>
        </>
      ) : (
        <div className="flex items-center gap-2">
          <span>{say({ key: "modules.biometrics.sheet.now" })}</span>
          <span aria-hidden className="text-text-muted before:content-['·']" />
          <button
            type="button"
            aria-expanded={false}
            className={LINK_BUTTON}
            onClick={() => {
              focusDate.current = true;
              onChange({ setWhen: true });
            }}
          >
            {say({ key: "modules.biometrics.sheet.change" })}
          </button>
        </div>
      )}
    </div>
  );
}
