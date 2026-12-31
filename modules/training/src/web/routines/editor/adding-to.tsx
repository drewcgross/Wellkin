import { useTrainingText } from "../../training-text.ts";
import { SPACE } from "../step-parts.tsx";
import type { Destination } from "./step-operations.ts";
import { usePlaceText } from "./use-place-text.ts";

/** Adding to the end or a series, or after a step, and where the library adds an exercise. */
export function AddingTo({ destination }: { destination: Destination }) {
  const say = useTrainingText();
  const { isEnd, isInside, place } = usePlaceText(destination);
  return (
    <>
      {say({
        key:
          isEnd || isInside
            ? "modules.training.routines.editor.library.addingTo"
            : "modules.training.routines.editor.library.addingAfter",
      })}
      {SPACE}
      <strong className="font-bold">{place}</strong>
    </>
  );
}
