import { Flame, type LucideIcon, TextAlignStart, Timer, Wind } from "lucide-react";
import type { ReactNode } from "react";
import { type InstructionStep, StepKind, type TimedStep } from "../../routine/routine-document.ts";
import { useTrainingText } from "../training-text.ts";
import { useBreakText } from "./break-text.ts";
import { NotStated, StepNote } from "./step-parts.tsx";

export type SupportingStepData = TimedStep | InstructionStep;

export const SUPPORTING_ICON: Record<SupportingStepData["kind"], LucideIcon> = {
  [StepKind.WarmUp]: Flame,
  [StepKind.Cooldown]: Wind,
  [StepKind.Rest]: Timer,
  [StepKind.Instruction]: TextAlignStart,
};

/** What a supporting step says: its time, or an instruction's words. */
export function SupportingValue({ step }: { step: SupportingStepData }) {
  const say = useTrainingText();
  const breakText = useBreakText();
  if (step.kind !== StepKind.Instruction) {
    return step.time === null ? <NotStated /> : breakText(step.time);
  }
  return step.text ? (
    <span className="break-words whitespace-pre-line">{step.text}</span>
  ) : (
    <span className="text-text-muted">
      {say({ key: "modules.training.routines.instruction.empty" })}
    </span>
  );
}

/** A warm-up, rest, cooldown or instruction: a quiet row between the numbered cards. */
export function SupportingStep({
  step,
  actions,
}: {
  step: SupportingStepData;
  /** What can be done to it, at the end of its row. */
  actions?: ReactNode;
}) {
  const say = useTrainingText();
  const Icon = SUPPORTING_ICON[step.kind];
  // On a phone, an instruction beside its actions takes the row's width under its label.
  const isUnder = step.kind === StepKind.Instruction && actions !== undefined;
  return (
    <li
      className={`flex min-h-6 gap-2 px-1 py-1.5 sm:gap-3 sm:px-3 @max-[280px]:flex-wrap ${isUnder ? "max-sm:flex-wrap" : ""}`}
    >
      <span className="text-text-muted inline-flex w-7 shrink-0 justify-center pt-0.5">
        <Icon aria-hidden className="size-5" />
      </span>
      <span className="w-22 shrink-0 font-semibold sm:w-24">
        {say({ key: `modules.training.routines.step.${step.kind}` })}
      </span>
      <div
        className={`min-w-0 tabular-nums @max-[280px]:basis-full @max-[280px]:pl-9 ${isUnder ? "max-sm:order-last max-sm:basis-full max-sm:pl-9" : ""}`}
      >
        <SupportingValue step={step} />
        {step.kind !== StepKind.Instruction && <StepNote note={step.note} tone="muted" />}
      </div>
      {actions && <div className="ms-auto">{actions}</div>}
    </li>
  );
}
