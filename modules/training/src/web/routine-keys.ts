import type { QueryClient } from "@tanstack/react-query";

// The query keys of routines, which a change to an exercise or a favourite reads again too.

/** The routines the user can list. */
export const ROUTINES_KEY = ["modules.training.listRoutines"];
/** Every system routine, as administrators list them. */
export const SYSTEM_ROUTINES_KEY = ["modules.training.listSystemRoutines"];
/** The system routines that use an exercise. */
export const ROUTINES_USING_KEY = ["modules.training.listRoutinesUsingExercise"];
/** Wellkin's groups, with what each says of its routines. */
export const ROUTINE_GROUPS_KEY = ["modules.training.listRoutineGroups"];
/** Every group of routines, as administrators list them. */
export const SYSTEM_ROUTINE_GROUPS_KEY = ["modules.training.listSystemRoutineGroups"];
/** One of them, as its editor opens it. */
export const SYSTEM_ROUTINE_GROUP_KEY = ["modules.training.getSystemRoutineGroup"];
/** The groups a system routine is in. */
export const GROUPS_USING_KEY = ["modules.training.listGroupsUsingRoutine"];
/** Every routine read in full. */
export const ROUTINE_KEY = ["modules.training.getRoutine"];

/** Refetches every list a routine's change shows in: each reads its name, steps or retirement. */
export const invalidateRoutineLists = (queryClient: QueryClient) =>
  Promise.all(
    [
      ROUTINES_KEY,
      SYSTEM_ROUTINES_KEY,
      ROUTINES_USING_KEY,
      ROUTINE_GROUPS_KEY,
      SYSTEM_ROUTINE_GROUPS_KEY,
      SYSTEM_ROUTINE_GROUP_KEY,
      GROUPS_USING_KEY,
    ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  );
