import { exercisesIn, type RoutineStep } from "./routine-document.ts";
import { equipmentOf, type RequirementOf, type RoutineEquipment } from "./routine-equipment.ts";
import { type MusclesOfExercise, musclesOf, type RoutineMuscles } from "./routine-muscles.ts";
import { type RoutineTime, timeOf } from "./time-estimate.ts";

// Everything a routine says about itself that its author never enters (R-7, R-8), in one place
// for the server's reads and for a routine that isn't saved yet.

/** What an exercise says that decides a routine's facts. */
export interface FactsOfExercise<Equipment extends { id: string } = { id: string }>
  extends MusclesOfExercise {
  equipmentRequirement: RequirementOf<Equipment>;
}

export interface RoutineFacts<Equipment extends { id: string } = { id: string }> {
  /** How many different exercises it uses. */
  exerciseCount: number;
  time: RoutineTime | null;
  muscles: RoutineMuscles;
  equipment: RoutineEquipment<Equipment>;
}

/** The facts of `steps`; an exercise `exerciseOf` doesn't know says nothing about itself. */
export function factsOf<Equipment extends { id: string }>(
  steps: readonly RoutineStep[],
  exerciseOf: (id: string) => FactsOfExercise<Equipment> | undefined,
): RoutineFacts<Equipment> {
  const ids = [...new Set(exercisesIn(steps).map(({ exerciseId }) => exerciseId))];
  return {
    exerciseCount: ids.length,
    time: timeOf(steps),
    muscles: musclesOf(steps, exerciseOf),
    equipment: equipmentOf(
      ids.map((id) => ({
        id,
        equipmentRequirement: exerciseOf(id)?.equipmentRequirement ?? { kind: "unknown" },
      })),
    ),
  };
}
