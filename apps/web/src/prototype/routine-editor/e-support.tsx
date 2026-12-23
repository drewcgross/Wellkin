/* oxlint-disable -- PROTOTYPE (#295): throwaway, never merged. */
// PROTOTYPE (#295) Variant E's supporting steps: warm-up, cooldown, rest and note as light rows,
// no card and no number. The duration is typed in place; a note shows once written or asked for.
import { ActionMenu, type ActionMenuItem } from "@wellkin/core/web";
import { Flame, MessageSquareText, Timer, Wind } from "lucide-react";
import type { NoteStep, TimedStep } from "./data.ts";
import { RecoveryInput } from "./e-exercise.tsx";
import { QuietText } from "./e-inputs.tsx";
import { t } from "./text.tsx";

const ICON = { warmup: Flame, cooldown: Wind, rest: Timer, note: MessageSquareText } as const;
const NAME = { warmup: "Warm-up", cooldown: "Cooldown", rest: "Rest", note: "Note" } as const;

export function SupportRow({
  step,
  onChange,
  menu,
  noting,
}: {
  step: TimedStep | NoteStep;
  onChange: (s: TimedStep | NoteStep) => void;
  menu: readonly ActionMenuItem[];
  noting: boolean;
}) {
  const Icon = ICON[step.kind];
  const name = NAME[step.kind];
  return (
    <div
      data-step={step.id}
      className="flex items-start gap-3 rounded-lg px-1 transition-colors sm:px-5"
    >
      <Icon aria-hidden className="text-text-muted mt-3.5 size-4 shrink-0" />
      {step.kind === "note" ? (
        <div className="min-w-0 grow">
          <QuietText
            label="Note"
            value={step.note}
            placeholder="Write a note for this point in the routine"
            autoFocus={step.note === ""}
            onChange={(note) => onChange({ ...step, note })}
          />
        </div>
      ) : (
        <div className="flex min-w-0 grow flex-wrap items-start gap-x-4">
          <span className="text-text-muted w-20 shrink-0 pt-2.5">{name}</span>
          <RecoveryInput
            label={name}
            value={step.duration}
            onChange={(duration) => onChange({ ...step, duration })}
          />
          {(step.note !== "" || noting) && (
            <div className="min-w-0 grow basis-60">
              <QuietText
                label={`Note, ${name.toLowerCase()}`}
                value={step.note}
                autoFocus={step.note === ""}
                placeholder="What to do"
                onChange={(note) => onChange({ ...step, note })}
              />
            </div>
          )}
        </div>
      )}
      <ActionMenu label={t(`Actions for ${name.toLowerCase()}`)} items={menu} className="ml-auto" />
    </div>
  );
}
