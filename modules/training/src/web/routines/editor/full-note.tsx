import { useLayoutEffect, useRef } from "react";
import { useTrainingText } from "../../training-text.ts";
import { type Held, HELD_MAX } from "./routine-room.ts";

/**
 * Why nothing more can be added, in words beside the buttons it turns off, which name it by `id`
 * as their description. When the button just used is one of them, focus comes here, not nowhere.
 */
export function FullNote({ id, of, className }: { id: string; of: Held; className?: string }) {
  const say = useTrainingText();
  const note = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const used = document.activeElement;
    if (used?.matches(":disabled") && used.getAttribute("aria-describedby") === id) {
      note.current?.focus();
    }
  }, [id]);
  return (
    <p ref={note} id={id} role="status" tabIndex={-1} className={className}>
      {say({
        key: `modules.training.routines.editor.full.${of}`,
        values: { max: String(HELD_MAX[of]) },
      })}
    </p>
  );
}
