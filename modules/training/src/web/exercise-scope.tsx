import { type Capabilities, valueOf, type WellkinClient } from "@wellkin/client";
import { createContext, type ReactNode, use } from "react";
import { ADMINISTRATION_EXERCISES_PATH } from "./administration/paths.ts";
import type { ExerciseSummary } from "./exercises-query.ts";
import { EXERCISES_PATH, editExercisePath, exercisePath, NEW_EXERCISE_PATH } from "./paths.ts";

// Whose exercises the library, an exercise's page and the editor change: the user's own, in
// Training, or Wellkin's system exercises, in the Training catalogue (ADR 0012). The screens are
// the same; what they call and where they lead differ.

type Input<Id extends keyof Capabilities> = Capabilities[Id]["input"];
type Write<Id extends keyof Capabilities> = (
  client: WellkinClient,
  input: Input<Id>,
) => Promise<Capabilities[Id]["output"]>;

export interface ExerciseScope {
  /** The Training catalogue's system exercises, for administrators; else the user's library. */
  system: boolean;
  /** Whether `exercise` is one changed here. */
  changes: (exercise: Pick<ExerciseSummary, "origin">) => boolean;
  /** The list and detail. */
  listPath: string;
  exercisePath: (id: string) => string;
  newPath: string;
  editPath: (id: string) => string;
  create: Write<"modules.training.createExercise">;
  edit: Write<"modules.training.editExercise">;
  retire: Write<"modules.training.retireExercise">;
  restore: Write<"modules.training.restoreExercise">;
  addLink: Write<"modules.training.addReferenceLink">;
  editLink: Write<"modules.training.editReferenceLink">;
  removeLink: Write<"modules.training.removeReferenceLink">;
  addImage: Write<"modules.training.addExerciseImage">;
  removeImage: Write<"modules.training.removeExerciseImage">;
}

/** The user's own exercises, in Training. */
export const PRIVATE_EXERCISES: ExerciseScope = {
  system: false,
  changes: (exercise) => exercise.origin === "private",
  listPath: EXERCISES_PATH,
  exercisePath,
  newPath: NEW_EXERCISE_PATH,
  editPath: editExercisePath,
  create: (client, input) => valueOf(client.invoke("modules.training.createExercise", input)),
  edit: (client, input) => valueOf(client.invoke("modules.training.editExercise", input)),
  retire: (client, input) => valueOf(client.invoke("modules.training.retireExercise", input)),
  restore: (client, input) => valueOf(client.invoke("modules.training.restoreExercise", input)),
  addLink: (client, input) => valueOf(client.invoke("modules.training.addReferenceLink", input)),
  editLink: (client, input) => valueOf(client.invoke("modules.training.editReferenceLink", input)),
  removeLink: (client, input) =>
    valueOf(client.invoke("modules.training.removeReferenceLink", input)),
  addImage: (client, input) => valueOf(client.invoke("modules.training.addExerciseImage", input)),
  removeImage: (client, input) =>
    valueOf(client.invoke("modules.training.removeExerciseImage", input)),
};

const administeredPath = (id: string) => `${ADMINISTRATION_EXERCISES_PATH}/${id}`;

/** Wellkin's system exercises, in the Training catalogue, for administrators. */
export const SYSTEM_EXERCISES: ExerciseScope = {
  system: true,
  changes: (exercise) => exercise.origin === "system",
  listPath: ADMINISTRATION_EXERCISES_PATH,
  exercisePath: administeredPath,
  newPath: `${ADMINISTRATION_EXERCISES_PATH}/new`,
  editPath: (id) => `${administeredPath(id)}/edit`,
  create: (client, input) => valueOf(client.invoke("modules.training.createSystemExercise", input)),
  edit: (client, input) => valueOf(client.invoke("modules.training.editSystemExercise", input)),
  retire: (client, input) => valueOf(client.invoke("modules.training.retireSystemExercise", input)),
  restore: (client, input) =>
    valueOf(client.invoke("modules.training.restoreSystemExercise", input)),
  addLink: (client, input) =>
    valueOf(client.invoke("modules.training.addSystemReferenceLink", input)),
  editLink: (client, input) =>
    valueOf(client.invoke("modules.training.editSystemReferenceLink", input)),
  removeLink: (client, input) =>
    valueOf(client.invoke("modules.training.removeSystemReferenceLink", input)),
  addImage: (client, input) =>
    valueOf(client.invoke("modules.training.addSystemExerciseImage", input)),
  removeImage: (client, input) =>
    valueOf(client.invoke("modules.training.removeSystemExerciseImage", input)),
};

const ScopeContext = createContext<ExerciseScope>(PRIVATE_EXERCISES);

/** Whose exercises the screens below change; the user's own unless a provider says otherwise. */
export const useExerciseScope = (): ExerciseScope => use(ScopeContext);

/** The screens in `children` change Wellkin's system exercises. */
export function SystemExercises({ children }: { children: ReactNode }) {
  return <ScopeContext value={SYSTEM_EXERCISES}>{children}</ScopeContext>;
}
