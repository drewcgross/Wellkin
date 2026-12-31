import * as AlertDialog from "@radix-ui/react-alert-dialog";
import {
  isValidElement,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useCallback,
  useRef,
  useState,
} from "react";
import { Button } from "../button/button.tsx";
import type { coreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf, TextDescriptor } from "../../text/translator.ts";
import { modalOpened } from "../dialog/open-modals.ts";
import { useText } from "../text/text.tsx";

interface Triggered {
  /** The element that opens the dialog; it gets focus back when the dialog closes. */
  trigger: ReactElement;
  open?: never;
  onOpenChange?: never;
  returnFocusTo?: never;
}

/** Opened by the caller, as from a menu item that is gone once the dialog shows. */
interface Controlled {
  trigger?: never;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Gets focus back when the dialog closes. */
  returnFocusTo: RefObject<HTMLElement | null>;
}

export type ConfirmDialogProps = (Triggered | Controlled) & {
  title: TextDescriptor;
  /**
   * The UI text under the title, or an element of it, for text shown one way and read aloud
   * another.
   */
  description: TextDescriptor | ReactElement;
  confirmLabel: TextDescriptor;
  /** Defaults to "Cancel". */
  cancelLabel?: TextDescriptor | undefined;
  /** Runs when the user confirms; the dialog then closes. */
  onConfirm: () => void;
  confirmDisabled?: boolean | undefined;
  /** Extra content between the description and the actions, such as an optional note field. */
  children?: ReactNode;
};

const CANCEL: DescriptorOf<typeof coreCatalogue> = { key: "core.actions.cancel" };

/**
 * A modal confirm for a deliberate or destructive action. Focus starts on Cancel, Esc cancels,
 * Tab stays within the dialog while it is open, and focus returns to the trigger (or
 * `returnFocusTo`) on close. It sits above everything on the page: panels, menus, and any sheet or
 * dialog open when it opens, as it is a native modal `<dialog>` like them.
 */
export function ConfirmDialog({
  trigger,
  open,
  onOpenChange,
  returnFocusTo,
  title,
  description,
  confirmLabel,
  cancelLabel = CANCEL,
  onConfirm,
  confirmDisabled,
  children,
}: ConfirmDialogProps) {
  const text = useText();
  const [isOpenHere, setOpenHere] = useState(false);
  const change = (next: boolean) => {
    setOpenHere(next);
    onOpenChange?.(next);
  };
  const cancel = useRef<HTMLButtonElement>(null);
  const show = useCallback((dialog: HTMLDialogElement | null) => {
    if (!dialog) return undefined;
    if (!dialog.open) dialog.showModal();
    const closed = modalOpened(dialog);
    // The browser gives focus to the first control instead, which may be in `children`.
    cancel.current?.focus();
    return closed;
  }, []);
  return (
    <AlertDialog.Root open={open ?? isOpenHere} onOpenChange={change}>
      {trigger && <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>}
      <AlertDialog.Portal>
        {/* Unseen, as the dialog has a shade of its own: it keeps the page from scrolling. */}
        <AlertDialog.Overlay className="fixed inset-0" />
        <AlertDialog.Content
          asChild
          onCloseAutoFocus={(event) => {
            if (!returnFocusTo) return;
            event.preventDefault();
            returnFocusTo.current?.focus();
          }}
        >
          <dialog
            ref={show}
            // The browser's own cancel, a phone's Back: it closes through its owner, as Esc does.
            onCancel={(event) => {
              event.preventDefault();
              change(false);
            }}
            onClose={() => change(false)}
            className="bg-surface text-text backdrop:bg-text/50 fixed inset-0 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-[min(28rem,calc(100vw-2rem))] flex-col gap-4 overflow-y-auto rounded-xl p-6 shadow-lg"
          >
            <AlertDialog.Title className="text-xl font-bold">{text(title)}</AlertDialog.Title>
            <AlertDialog.Description>
              {isValidElement(description) ? description : text(description)}
            </AlertDialog.Description>
            {children}
            <div className="flex flex-wrap justify-end gap-2">
              <AlertDialog.Cancel asChild>
                <Button ref={cancel} variant="secondary">
                  {text(cancelLabel)}
                </Button>
              </AlertDialog.Cancel>
              <AlertDialog.Action asChild>
                <Button onClick={onConfirm} disabled={confirmDisabled}>
                  {text(confirmLabel)}
                </Button>
              </AlertDialog.Action>
            </div>
          </dialog>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
