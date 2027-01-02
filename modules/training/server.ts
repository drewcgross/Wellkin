// Public entrypoint (@wellkin/training/server): the module's server manifest. Only composition
// roots import it.
import { fileURLToPath } from "node:url";
import type { Database, ServerModule } from "@wellkin/core/server";
import { trainingMessages } from "./messages.ts";
import { BASELINE } from "./src/baseline/catalogue.ts";
import { trainingMetadata } from "./src/messages-metadata.ts";
import { copyExercise } from "./src/server/copy-exercise.ts";
import { addReferenceLink } from "./src/server/add-reference-link.ts";
import {
  addExerciseImage,
  getExerciseImage,
  removeExerciseImage,
} from "./src/server/reference-images.ts";
import { createExercise } from "./src/server/create-exercise.ts";
import { editExercise } from "./src/server/edit-exercise.ts";
import { editReferenceLink, removeReferenceLink } from "./src/server/edit-reference-link.ts";
import { createVocabularyItem } from "./src/server/create-vocabulary-item.ts";
import {
  getAvailableEquipment,
  listEquipment,
  setAvailableEquipment,
} from "./src/server/available-equipment.ts";
import { getExercise } from "./src/server/get-exercise.ts";
import { getExerciseAsOf } from "./src/server/get-exercise-as-of.ts";
import { getExerciseChoices } from "./src/server/get-exercise-choices.ts";
import { addPersonalTag } from "./src/server/add-personal-tag.ts";
import { addRoutinePersonalTag } from "./src/server/add-routine-personal-tag.ts";
import { listPersonalTags } from "./src/server/list-personal-tags.ts";
import { removePersonalTag } from "./src/server/remove-personal-tag.ts";
import { removeRoutinePersonalTag } from "./src/server/remove-routine-personal-tag.ts";
import { renamePersonalTag } from "./src/server/rename-personal-tag.ts";
import { importBaseline } from "./src/server/import-baseline.ts";
import { importStarters } from "./src/server/import-starters.ts";
import { listExercises } from "./src/server/list-exercises.ts";
import { listReferenceLinks } from "./src/server/list-reference-links.ts";
import { listFavourites } from "./src/server/list-favourites.ts";
import { copyRoutine } from "./src/server/copy-routine.ts";
import { createRoutine } from "./src/server/create-routine.ts";
import { editRoutine } from "./src/server/edit-routine.ts";
import { getRoutine } from "./src/server/get-routine.ts";
import { getRoutineAsOf } from "./src/server/get-routine-as-of.ts";
import { listRoutines } from "./src/server/list-routines.ts";
import { listRoutineGroups } from "./src/server/routine-groups.ts";
import { listVariations } from "./src/server/list-variations.ts";
import { restoreExercise, retireExercise } from "./src/server/retire-exercise.ts";
import { restoreRoutine, retireRoutine } from "./src/server/retire-routine.ts";
import { setFavourite } from "./src/server/set-favourite.ts";
import { setRoutineFavourite } from "./src/server/set-routine-favourite.ts";
import { listVocabularies } from "./src/server/list-vocabularies.ts";
import { renameVocabularyItem } from "./src/server/rename-vocabulary-item.ts";
import {
  restoreVocabularyItem,
  retireVocabularyItem,
} from "./src/server/retire-vocabulary-item.ts";
import { syncVocabularies } from "./src/server/sync-vocabularies.ts";
import {
  createSystemExercise,
  editSystemExercise,
  listSystemExercises,
  restoreSystemExercise,
  retireSystemExercise,
} from "./src/server/system-exercises.ts";
import {
  addSystemExerciseImage,
  addSystemReferenceLink,
  editSystemReferenceLink,
  removeSystemExerciseImage,
  removeSystemReferenceLink,
} from "./src/server/system-references.ts";
import {
  createRoutineGroup,
  editRoutineGroup,
  getSystemRoutineGroup,
  listGroupsUsingRoutine,
  listSystemRoutineGroups,
  restoreRoutineGroup,
  retireRoutineGroup,
} from "./src/server/system-routine-groups.ts";
import {
  createSystemRoutine,
  editSystemRoutine,
  listRoutinesUsingExercise,
  listSystemRoutines,
  restoreSystemRoutine,
  retireSystemRoutine,
} from "./src/server/system-routines.ts";
import { STARTERS } from "./src/starter/catalogue.ts";
import { MUSCLE_GROUPS } from "./src/vocabulary/muscle-groups.ts";
import { PERFORMANCE_FIELDS } from "./src/vocabulary/performance-fields.ts";

/**
 * On every migrate: the code vocabularies first, as the baseline's exercises name them,
 * and last the starter routines, which use those exercises.
 */
async function afterMigrate(db: Database): Promise<void> {
  await syncVocabularies(db, {
    muscleGroups: MUSCLE_GROUPS,
    performanceFields: PERFORMANCE_FIELDS,
  });
  await importBaseline(db, BASELINE);
  await importStarters(db, STARTERS, BASELINE.exercises);
}

export const trainingServer: ServerModule = {
  id: "training",
  name: "modules.training.name",
  schema: "mod_training",
  migrations: fileURLToPath(new URL("./migrations", import.meta.url)),
  afterMigrate,
  capabilities: [
    listExercises,
    getExercise,
    getExerciseAsOf,
    getExerciseChoices,
    createExercise,
    editExercise,
    copyExercise,
    addExerciseImage,
    getExerciseImage,
    removeExerciseImage,
    retireExercise,
    restoreExercise,
    listVariations,
    listReferenceLinks,
    addReferenceLink,
    editReferenceLink,
    removeReferenceLink,
    listFavourites,
    setFavourite,
    setRoutineFavourite,
    listPersonalTags,
    addPersonalTag,
    removePersonalTag,
    renamePersonalTag,
    addRoutinePersonalTag,
    removeRoutinePersonalTag,
    listVocabularies,
    createVocabularyItem,
    renameVocabularyItem,
    retireVocabularyItem,
    restoreVocabularyItem,
    listSystemExercises,
    createSystemExercise,
    editSystemExercise,
    retireSystemExercise,
    restoreSystemExercise,
    addSystemReferenceLink,
    editSystemReferenceLink,
    removeSystemReferenceLink,
    addSystemExerciseImage,
    removeSystemExerciseImage,
    getAvailableEquipment,
    setAvailableEquipment,
    listEquipment,
    listRoutines,
    listRoutineGroups,
    getRoutine,
    getRoutineAsOf,
    createRoutine,
    editRoutine,
    copyRoutine,
    retireRoutine,
    restoreRoutine,
    listSystemRoutines,
    createSystemRoutine,
    editSystemRoutine,
    retireSystemRoutine,
    restoreSystemRoutine,
    listRoutinesUsingExercise,
    listSystemRoutineGroups,
    getSystemRoutineGroup,
    createRoutineGroup,
    editRoutineGroup,
    retireRoutineGroup,
    restoreRoutineGroup,
    listGroupsUsingRoutine,
  ],
  messages: trainingMessages,
  messageMetadata: trainingMetadata,
};
