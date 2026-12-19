import { X } from "lucide-react";
import { type ReactNode, useId } from "react";
import { Button } from "../button/button.tsx";
import type { coreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";
import { useModal } from "./use-modal.ts";
import { useUnsavedQuestion } from "./use-unsaved-question.tsx";

export interface DialogProps {
  /** The dialog's heading and accessible name, already rendered. */
  title: string;
  /** Close, Esc or a phone's Back was chosen; the owner stops rendering the dialog. */
  onClose: () => void;
  /**
   * The content holds changes not yet saved. Close, Esc and Back then ask first, inside the dialog,
   * whether to discard them. The content's own Cancel is an explicit discard and closes at once.
   */
  unsaved?: boolean | undefined;
  /** The dialog's content, its actions included; none while it loads. */
  children?: ReactNode;
}

const CLOSE: DescriptorOf<typeof coreCatalogue> = { key: "core.actions.close" };

/**
 * A modal box centred over the current page, open while rendered, for a focused, infrequent edit.
 * A native modal `<dialog>`, so the page behind is inert, Tab stays inside, and focus returns to
 * what opened it.
 */
export function Dialog({ title, onClose, unsaved = false, children }: DialogProps) {
  const text = useText();
  const id = useId();
  const { asking, requestClose, question } = useUnsavedQuestion(unsaved, onClose);
  const modal = useModal(requestClose);

  return (
    <dialog
      {...modal}
      aria-labelledby={`${id}-title`}
      className="bg-surface text-text backdrop:bg-text/50 m-auto flex max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100vw-2rem))] flex-col gap-6 overflow-y-auto rounded-xl p-6 shadow-lg"
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id={`${id}-title`} className="text-text-strong text-2xl font-bold">
          {title}
        </h2>
        {/* Hidden, not unmounted, while asking, so Keep editing can give it focus back. */}
        <Button
          variant="link"
          className={`text-text-muted hover:text-text -mt-2 -mr-3 shrink-0 ${asking ? "hidden" : ""}`}
          aria-label={text(CLOSE)}
          onClick={requestClose}
        >
          <X aria-hidden className="size-5" />
        </Button>
      </div>
      {/* Hidden, not unmounted, while asking: Keep editing returns to the changes as they were. */}
      <div className={asking ? "hidden" : "contents"}>{children}</div>
      {question}
    </dialog>
  );
}
