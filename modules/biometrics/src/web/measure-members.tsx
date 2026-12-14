import type { DescriptorOf } from "@wellkin/core";
import { Button, useText } from "@wellkin/core/web";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import type { BiometricsMessages } from "../../messages.ts";
import { type Measure, measureName } from "./display.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

/** The UI text each kind of measure set uses for its members. */
const COPY = {
  checkIn: {
    legend: "modules.biometrics.checkIns.members",
    none: "modules.biometrics.checkIns.noMembers",
    hint: "modules.biometrics.checkIns.membersHint",
    moveUp: "modules.biometrics.checkIns.moveMemberUp",
    moveDown: "modules.biometrics.checkIns.moveMemberDown",
  },
  group: {
    legend: "modules.biometrics.trackingGroups.members",
    none: "modules.biometrics.trackingGroups.noMembers",
    hint: "modules.biometrics.trackingGroups.membersHint",
    moveUp: "modules.biometrics.trackingGroups.moveMemberUp",
    moveDown: "modules.biometrics.trackingGroups.moveMemberDown",
  },
} as const;

export interface MeasureMembersProps {
  /** Whose members these are: a check-in's or a tracking group's. */
  of: keyof typeof COPY;
  /** The measures the user can add: for a check-in the ones they can record, for a tracking group all. */
  measures: readonly Measure[];
  /** The member measure ids, in order. */
  members: readonly Measure["id"][];
  onChange: (members: Measure["id"][]) => void;
}

/**
 * A check-in's or a tracking group's members in order: each can move up or down or be removed, and
 * any other added.
 */
export function MeasureMembers({ of, measures, members, onChange }: MeasureMembersProps) {
  const copy = COPY[of];
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const id = useId();
  const listed = members.flatMap((member) => measures.filter(({ id: known }) => known === member));
  const available = measures.filter(({ id: measureId }) => !members.includes(measureId));
  const [picked, setPicked] = useState<string>("");
  const choice = available.find(({ id: measureId }) => measureId === picked) ?? available[0];
  const pickerRef = useRef<HTMLSelectElement>(null);

  const move = (index: number, by: -1 | 1) => {
    const next = [...members];
    const [moved] = next.splice(index, 1);
    if (moved === undefined) return;
    next.splice(index + by, 0, moved);
    onChange(next);
  };

  return (
    <fieldset aria-describedby={`${id}-hint`} className="flex flex-col gap-4">
      <legend className="mb-1 text-lg font-semibold">{say({ key: copy.legend })}</legend>
      <p id={`${id}-hint`} className="text-text-muted text-sm">
        {say({
          key: listed.length === 0 ? copy.none : copy.hint,
        })}
      </p>
      {listed.length > 0 && (
        <ol className="flex flex-col gap-2">
          {listed.map((measure, index) => {
            const values = { measure: text(measureName(measure)) };
            return (
              <li key={measure.id} className="flex items-center gap-2">
                <span className="min-w-40 flex-1">{values.measure}</span>
                <Button
                  variant="secondary"
                  className="px-3"
                  disabled={index === 0}
                  aria-label={say({ key: copy.moveUp, values })}
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp aria-hidden className="size-5" />
                </Button>
                <Button
                  variant="secondary"
                  className="px-3"
                  disabled={index === listed.length - 1}
                  aria-label={say({ key: copy.moveDown, values })}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown aria-hidden className="size-5" />
                </Button>
                <Button
                  variant="secondary"
                  className="px-3"
                  aria-label={say({ key: "modules.biometrics.recording.remove", values })}
                  onClick={() => {
                    onChange(members.filter((member) => member !== measure.id));
                    pickerRef.current?.focus();
                  }}
                >
                  <X aria-hidden className="size-5" />
                </Button>
              </li>
            );
          })}
        </ol>
      )}
      {choice && (
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-add`} className="font-semibold">
              {say({ key: "modules.biometrics.recording.addMeasure" })}
            </label>
            <select
              id={`${id}-add`}
              ref={pickerRef}
              className="border-border-strong bg-surface text-text min-h-11 w-56 rounded-lg border px-3"
              value={choice.id}
              onChange={(event) => setPicked(event.target.value)}
            >
              {available.map((measure) => (
                <option key={measure.id} value={measure.id}>
                  {text(measureName(measure))}
                </option>
              ))}
            </select>
          </div>
          <Button
            variant="secondary"
            onClick={() => {
              setPicked("");
              onChange([...members, choice.id]);
            }}
          >
            <Plus aria-hidden className="size-5" />
            {say({ key: "modules.biometrics.recording.add" })}
          </Button>
        </div>
      )}
    </fieldset>
  );
}
