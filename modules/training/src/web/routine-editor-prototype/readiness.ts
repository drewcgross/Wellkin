/* oxlint-disable -- PROTOTYPE (issue 295): throwaway, never merged. */
// PROTOTYPE (issue 295). What a draft still needs before it is ready to use, and where each thing is.
import type { Routine, Step } from "./model.ts";
import { stepNumbers } from "./operations.ts";
import { type BareNumber, parseTime } from "./time.ts";

/** A thing to finish: what the link says, and the field or step it leads to. */
export interface ToFinish {
  label: string;
  /** The DOM id of the field the link focuses. */
  target: string;
}

/** The DOM id of a field: one place, so a readiness link and the field agree. */
export const fieldId = (...parts: string[]) => `rf-${parts.join("-")}`;

/** A time field's bare-number reading, by where it is (ROUTINE_EDITOR_DECISIONS.md, Typing a time). */
export const bareFor = (
  where: "warmUp" | "cooldown" | "cardio" | "hold" | "rest" | "recovery" | "seriesCardio",
): BareNumber =>
  where === "warmUp" || where === "cooldown" || where === "cardio"
    ? "minutes"
    : where === "hold"
      ? "seconds"
      : "split";

/** Whether a time field's text is not a time. Empty is never invalid. */
export const invalidTime = (text: string, bare: BareNumber = "split") =>
  parseTime(text, bare) === null;

/** Every time field of a step: its id, its text, its bare reading and its name in "Fix the … time". */
export function timeFields(
  step: Step,
): { id: string; text: string; bare: BareNumber; name: string }[] {
  switch (step.kind) {
    case "warmUp":
    case "cooldown":
    case "rest":
      return [
        {
          id: fieldId(step.id, "duration"),
          text: step.duration,
          bare: bareFor(step.kind),
          name: { warmUp: "warm-up", cooldown: "cooldown", rest: "rest" }[step.kind],
        },
      ];
    case "instruction":
      return [];
    case "series": {
      const fields: { id: string; text: string; bare: BareNumber; name: string }[] = step.recovery
        ? [
            {
              id: fieldId(step.id, "recovery"),
              text: step.recovery,
              bare: "split" as const,
              name: "recovery",
            },
          ]
        : [];
      for (const m of step.members) {
        const rows = m.byRound ?? [m.shared];
        rows.forEach((p, i) => {
          const at = m.byRound ? `-${i}` : "";
          fields.push(
            { id: fieldId(m.id, `time${at}`), text: p.time, bare: "seconds", name: "hold" },
            {
              id: fieldId(m.id, `duration${at}`),
              text: p.duration,
              bare: "split",
              name: "duration",
            },
            { id: fieldId(m.id, `pace${at}`), text: p.pace, bare: "minutes", name: "pace" },
          );
        });
      }
      return fields;
    }
    case "exercise": {
      const cardio = step.exercise.cardio ? "minutes" : "split";
      if (!step.sets)
        return [
          { id: fieldId(step.id, "time"), text: step.shared.time, bare: "seconds", name: "hold" },
          {
            id: fieldId(step.id, "duration"),
            text: step.shared.duration,
            bare: cardio,
            name: "duration",
          },
          { id: fieldId(step.id, "pace"), text: step.shared.pace, bare: "minutes", name: "pace" },
          {
            id: fieldId(step.id, "recovery"),
            text: step.recovery,
            bare: "split",
            name: "recovery",
          },
        ];
      return step.sets.flatMap((s) => [
        { id: fieldId(s.id, "time"), text: s.time, bare: "seconds" as const, name: "hold" },
        { id: fieldId(s.id, "duration"), text: s.duration, bare: cardio, name: "duration" },
        { id: fieldId(s.id, "pace"), text: s.pace, bare: "minutes" as const, name: "pace" },
        {
          id: fieldId(s.id, "recovery"),
          text: s.recovery,
          bare: "split" as const,
          name: "recovery",
        },
      ]);
    }
  }
}

/** The things still to finish, in the order they appear on the page. */
export function toFinish(routine: Routine): ToFinish[] {
  const out: ToFinish[] = [];
  if (!routine.name.trim()) out.push({ label: "Name the routine", target: fieldId("name") });
  const numbers = stepNumbers(routine);
  let exercises = 0;
  for (const step of routine.steps) {
    for (const f of timeFields(step))
      if (invalidTime(f.text, f.bare)) out.push({ label: `Fix the ${f.name} time`, target: f.id });
    if (step.kind === "exercise") exercises++;
    if (step.kind === "series") {
      exercises += step.members.length;
      if (step.members.length === 0)
        out.push({
          label: `Add an exercise to series ${numbers.get(step.id)}`,
          target: `series-${step.id}`,
        });
    }
    if (step.kind === "instruction" && !step.text.trim())
      out.push({ label: "Write the instruction", target: fieldId(step.id, "text") });
  }
  // An empty series already says where the first exercise goes (board 13).
  const emptySeries = out.some((f) => f.label.startsWith("Add an exercise to series"));
  if (exercises === 0 && !emptySeries)
    out.push({ label: "Add an exercise", target: fieldId("add-exercise") });
  return out;
}
