import { X } from "lucide-react";
import { type ReactNode, useId } from "react";
import { Button } from "../button/button.tsx";
import type { coreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";
import { useModal } from "../dialog/use-modal.ts";
import { useUnsavedQuestion } from "../dialog/use-unsaved-question.tsx";

export interface SheetProps {
  /** The sheet's heading and accessible name, already rendered (it may hold user text). */
  title: string;
  /** A line under the heading saying what the sheet is for, which also describes it. */
  description?: string | undefined;
  /** Close or Esc was chosen; the owner stops rendering the sheet. */
  onClose: () => void;
  /**
   * The content holds changes not yet saved. Close and Esc then ask first, inside the sheet,
   * whether to discard them. The content's own Cancel is an explicit discard and closes at once.
   */
  unsaved?: boolean | undefined;
  /** A quiet action on the whole sheet, beside its heading and before Close, such as Clear filters. */
  action?: ReactNode;
  children: ReactNode;
}

const CLOSE: DescriptorOf<typeof coreCatalogue> = { key: "core.actions.close" };

/**
 * A modal panel over the current page, open while rendered: full screen on a phone, along the
 * right edge on a wider screen. Esc or Close closes it. A native modal `<dialog>`, so the page
 * behind is inert, Tab stays inside, and focus returns to what opened it.
 */
export function Sheet({
  title,
  description,
  onClose,
  unsaved = false,
  action,
  children,
}: SheetProps) {
  const text = useText();
  const id = useId();
  const { asking, requestClose, question } = useUnsavedQuestion(unsaved, onClose);
  const modal = useModal(requestClose);

  return (
    <dialog
      {...modal}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-description` : undefined}
      className={[
        "bg-surface text-text fixed inset-0 m-0 flex h-dvh max-h-dvh w-full max-w-full flex-col p-0",
        "backdrop:bg-text/50 sm:left-auto sm:max-w-xl sm:shadow-lg xl:max-w-2xl",
        "motion-safe:transition-transform motion-safe:duration-200",
        "starting:translate-y-8 sm:starting:translate-x-8 sm:starting:translate-y-0",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-4 px-6 pt-6">
        <div className="flex flex-col gap-1">
          <h2 id={`${id}-title`} className="text-text-strong text-3xl font-bold">
            {title}
          </h2>
          {description && (
            <p id={`${id}-description`} className="text-text-muted">
              {description}
            </p>
          )}
        </div>
        {/* Hidden, not unmounted, while asking, so Keep editing can give it focus back. */}
        <div className={`-mt-1 -mr-3 flex shrink-0 items-center gap-2 ${asking ? "hidden" : ""}`}>
          {action}
          <Button
            variant="link"
            className="text-text-muted hover:text-text"
            aria-label={text(CLOSE)}
            onClick={requestClose}
          >
            <X aria-hidden className="size-5" />
          </Button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        {/* Hidden, not unmounted, while asking: Keep editing returns to the changes as they were. */}
        <div className={asking ? "hidden" : "contents"}>{children}</div>
        {question}
      </div>
    </dialog>
  );
}
