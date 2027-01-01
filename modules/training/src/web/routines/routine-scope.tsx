import { type Capabilities, valueOf, type WellkinClient } from "@wellkin/client";
import { createContext, type ReactNode, use } from "react";
import {
  ADMINISTRATION_EXERCISES_PATH,
  ADMINISTRATION_ROUTINES_PATH,
} from "../administration/paths.ts";
import {
  editRoutinePath,
  exercisePath,
  NEW_ROUTINE_PATH,
  ROUTINES_PATH,
  routinePath,
} from "../paths.ts";
import { ROUTINES_KEY, SYSTEM_ROUTINES_KEY } from "../routine-keys.ts";
import type { TrainingText } from "../training-text.ts";
import type { RoutineSummary } from "./routines-query.ts";

// Whose routines the list, a routine's page and the editor change: the user's own, in Training, or
// Wellkin's system routines, in the Training catalogue (ADR 0012). The screens are the same; what
// they call and where they lead differ.

type Write<Id extends keyof Capabilities> = (
  client: WellkinClient,
  input: Capabilities[Id]["input"],
) => Promise<Capabilities[Id]["output"]>;

export interface RoutineScope {
  /** The Training catalogue's system routines, for administrators; else the user's routines. */
  system: boolean;
  /** Whether `routine` is one changed here. */
  changes: (routine: Pick<RoutineSummary, "origin">) => boolean;
  /** The list's own query. */
  listKey: readonly string[];
  listPath: string;
  /** Marks a routine that isn't ready to use, as who changes it here reads it. */
  notReady: TrainingText;
  routinePath: (id: string) => string;
  newPath: string;
  editPath: (id: string) => string;
  /** The page of an exercise a routine uses. */
  exercisePath: (id: string) => string;
  create: Write<"modules.training.createRoutine">;
  edit: Write<"modules.training.editRoutine">;
  retire: Write<"modules.training.retireRoutine">;
  restore: Write<"modules.training.restoreRoutine">;
}

const PRIVATE_ROUTINES: RoutineScope = {
  system: false,
  changes: (routine) => routine.origin === "private",
  listKey: ROUTINES_KEY,
  listPath: ROUTINES_PATH,
  notReady: { key: "modules.training.routines.detailsMissing" },
  routinePath,
  newPath: NEW_ROUTINE_PATH,
  editPath: editRoutinePath,
  exercisePath,
  create: (client, input) => valueOf(client.invoke("modules.training.createRoutine", input)),
  edit: (client, input) => valueOf(client.invoke("modules.training.editRoutine", input)),
  retire: (client, input) => valueOf(client.invoke("modules.training.retireRoutine", input)),
  restore: (client, input) => valueOf(client.invoke("modules.training.restoreRoutine", input)),
};

const administeredPath = (id: string) => `${ADMINISTRATION_ROUTINES_PATH}/${id}`;

const SYSTEM_ROUTINES: RoutineScope = {
  system: true,
  changes: (routine) => routine.origin === "system",
  listKey: SYSTEM_ROUTINES_KEY,
  listPath: ADMINISTRATION_ROUTINES_PATH,
  notReady: { key: "modules.training.administration.routines.notReady" },
  routinePath: administeredPath,
  newPath: `${ADMINISTRATION_ROUTINES_PATH}/new`,
  editPath: (id) => `${administeredPath(id)}/edit`,
  exercisePath: (id) => `${ADMINISTRATION_EXERCISES_PATH}/${id}`,
  create: (client, input) => valueOf(client.invoke("modules.training.createSystemRoutine", input)),
  edit: (client, input) => valueOf(client.invoke("modules.training.editSystemRoutine", input)),
  retire: (client, input) => valueOf(client.invoke("modules.training.retireSystemRoutine", input)),
  restore: (client, input) =>
    valueOf(client.invoke("modules.training.restoreSystemRoutine", input)),
};

const ScopeContext = createContext<RoutineScope>(PRIVATE_ROUTINES);

/** Whose routines the screens below change; the user's own unless a provider says otherwise. */
export const useRoutineScope = (): RoutineScope => use(ScopeContext);

/** The screens in `children` change Wellkin's system routines. */
export function SystemRoutines({ children }: { children: ReactNode }) {
  return <ScopeContext value={SYSTEM_ROUTINES}>{children}</ScopeContext>;
}
