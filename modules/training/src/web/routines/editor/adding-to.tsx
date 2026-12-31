import { type TrainingText, useTrainingText } from "../../training-text.ts";
import { SPACE } from "../step-parts.tsx";
import type { Destination } from "./step-operations.ts";
import { usePlaceText } from "./use-place-text.ts";

const VERB = {
  in: { key: "modules.training.routines.editor.library.addingTo" },
  after: { key: "modules.training.routines.editor.library.addingAfter" },
  instead: { key: "modules.training.routines.libraryChange.replacing" },
} as const satisfies Record<string, TrainingText>;

/** What the library does with an exercise, and where: "Adding after #2 - Plank". */
export function AddingTo({ destination }: { destination: Destination }) {
  const say = useTrainingText();
  const { beside, place } = usePlaceText(destination);
  return (
    <>
      {say(VERB[beside])}
      {SPACE}
      <strong className="font-bold">{place}</strong>
    </>
  );
}
