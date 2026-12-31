import type { MeaningChanges } from "../../routine/changed-meaning.ts";
import type { AdoptedMeaning } from "../../routine/routine-document.ts";
import { performanceFieldOf } from "../../vocabulary/performance-fields.ts";
import type { TrainingText } from "../training-text.ts";
import { phraseOf } from "./activities-text.ts";

type Say = (descriptor: TrainingText) => string;

/** Performance fields in a sentence: "hold and load". */
const fieldsPhrase = (ids: readonly string[]) =>
  phraseOf(ids.map((id) => performanceFieldOf(id)?.name ?? id));

/** What `changes` did to an exercise that now means `current`: "Updated in the library: …". */
export function changesText(changes: MeaningChanges, current: AdoptedMeaning, say: Say): string {
  const { gained, lost } = changes;
  const { laterality, loadBasis, distanceScale } = current;
  const parts: TrainingText[] = [
    ...(gained.length === 0
      ? []
      : [
          {
            key: "modules.training.routines.libraryChange.gained",
            values: { fields: fieldsPhrase(gained) },
          } as const,
        ]),
    ...(lost.length === 0
      ? []
      : [
          {
            key: "modules.training.routines.libraryChange.lost",
            values: { fields: fieldsPhrase(lost) },
          } as const,
        ]),
    ...(changes.laterality
      ? [{ key: `modules.training.routines.libraryChange.laterality.${laterality}` } as const]
      : []),
    ...(changes.loadBasis && loadBasis !== null
      ? [{ key: `modules.training.routines.libraryChange.loadBasis.${loadBasis}` } as const]
      : []),
    ...(changes.distanceScale && distanceScale !== null
      ? [{ key: `modules.training.routines.libraryChange.distanceScale.${distanceScale}` } as const]
      : []),
  ];
  return say({
    key: "modules.training.routines.libraryChange.updated",
    values: { changes: parts.map(say).join("; ") },
  });
}
