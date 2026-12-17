import { X } from "lucide-react";
import { type ReactNode, useId } from "react";
import { Button } from "../button/button.tsx";
import type { coreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf } from "../../text/translator.ts";
import { useText } from "../text/text.tsx";
import { useModal } from "./use-modal.ts";

export interface DialogProps {
  /** The dialog's heading and accessible name, already rendered. */
  title: string;
  /** Close, Esc or a phone's Back was chosen; the owner stops rendering the dialog. */
  onClose: () => void;
  /** The dialog's content, its actions included. */
  children: ReactNode;
}

const CLOSE: DescriptorOf<typeof coreCatalogue> = { key: "core.actions.close" };

/**
 * A modal box centred over the current page, open while rendered, for a focused, infrequent edit.
 * A native modal `<dialog>`, so the page behind is inert, Tab stays inside, and focus returns to
 * what opened it.
 */
export function Dialog({ title, onClose, children }: DialogProps) {
  const text = useText();
  const id = useId();
  const modal = useModal(onClose);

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
        <Button
          variant="link"
          className="text-text-muted hover:text-text -mt-2 -mr-3 shrink-0"
          aria-label={text(CLOSE)}
          onClick={onClose}
        >
          <X aria-hidden className="size-5" />
        </Button>
      </div>
      {children}
    </dialog>
  );
}
