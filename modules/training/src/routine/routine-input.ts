import { userText } from "@wellkin/core";
import { z } from "zod";
import { withMeanings } from "./adopted-meaning.ts";
import {
  LONG_NOTE_MAX,
  ROUTINE_DESCRIPTION_MAX,
  ROUTINE_NAME_MAX,
  RoutineLevel,
  type RoutineStep,
  routineStepsInput,
} from "./routine-document.ts";
import { same } from "./set-summary.ts";

/** A whole routine: a field left out or null is none, so an edit sends every field it keeps. */
export const routineFields = {
  name: userText({ max: ROUTINE_NAME_MAX }).meta({
    description: `Required; up to ${ROUTINE_NAME_MAX} characters.`,
  }),
  description: userText({ max: ROUTINE_DESCRIPTION_MAX, multiLine: true })
    .nullable()
    .optional()
    .meta({ description: `What it is and why; up to ${ROUTINE_DESCRIPTION_MAX} characters.` }),
  level: z
    .enum(RoutineLevel)
    .nullable()
    .optional()
    .meta({ description: "The experience level it suits; none when not specified." }),
  note: userText({ max: LONG_NOTE_MAX, multiLine: true })
    .nullable()
    .optional()
    .meta({ description: `Guidance for doing it; up to ${LONG_NOTE_MAX} characters.` }),
  steps: routineStepsInput.optional().meta({
    description:
      "In order. May be empty, or hold an empty series or instruction: the routine is saved, but isn't ready to use.",
  }),
};
export const routineInput = z.object(routineFields);
export type RoutineInput = z.output<typeof routineInput>;

/** What a save asks for, of a routine stored. */
interface RoutineContents {
  name: string;
  description: string | null;
  level: RoutineLevel | null;
  note: string | null;
  steps: readonly RoutineStep[];
}

const withoutMeanings = (steps: readonly RoutineStep[]): unknown =>
  JSON.parse(
    JSON.stringify(steps, (key, value: unknown) => (key === "meaning" ? undefined : value)),
  );

/**
 * Whether `stored` holds what `sent` asks for, so a save sent again can tell it was stored. The
 * exercises' versions aren't compared: they may have moved on since the first try.
 */
export const holdsRoutine = (stored: RoutineContents, sent: RoutineInput): boolean =>
  same(
    {
      name: stored.name,
      description: stored.description,
      level: stored.level,
      note: stored.note,
      steps: withoutMeanings(stored.steps),
    },
    {
      name: sent.name,
      description: sent.description ?? null,
      level: sent.level ?? null,
      note: sent.note ?? null,
      steps: withoutMeanings(withMeanings(sent.steps ?? [], () => undefined)),
    },
  );
