import { useTrainingText } from "../../training-text.ts";
import { SPACE } from "../step-parts.tsx";
import type { Destination } from "./step-operations.ts";
import { usePlaceText } from "./use-place-text.ts";

/** Adding to or after, and where the library adds an exercise. */
export function AddingTo({ destination }: { destination: Destination }) {
  const say = useTrainingText();
  const { isEnd, place } = usePlaceText(destination);
  return (
    <>
      {say({
        key: isEnd
          ? "modules.training.routines.editor.library.addingTo"
          : "modules.training.routines.editor.library.addingAfter",
      })}
      {SPACE}
      <strong className="font-bold">{place}</strong>
    </>
  );
}
