import { useTrainingText } from "../../training-text.ts";
import { SPACE } from "../step-parts.tsx";
import type { Destination } from "./step-operations.ts";
import { usePlaceText } from "./use-place-text.ts";

/** Adding to, and where the library adds an exercise. */
export function AddingTo({ destination }: { destination: Destination }) {
  const say = useTrainingText();
  const { place } = usePlaceText(destination);
  return (
    <>
      {say({ key: "modules.training.routines.editor.library.addingTo" })}
      {SPACE}
      <strong className="font-bold">{say(place)}</strong>
    </>
  );
}
