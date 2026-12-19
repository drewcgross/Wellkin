import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { isValidElement, type ReactElement, type ReactNode, type RefObject } from "react";
import { Button } from "../button/button.tsx";
import type { coreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf, TextDescriptor } from "../../text/translator.ts";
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
 * `returnFocusTo`) on close. It sits above everything on the page, panels and menus included.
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
  return (
    <AlertDialog.Root
      {...(open === undefined
        ? {}
        : { open, onOpenChange: (next: boolean) => onOpenChange?.(next) })}
    >
      {trigger && <AlertDialog.Trigger asChild>{trigger}</AlertDialog.Trigger>}
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="bg-text/50 fixed inset-0 z-30" />
        <AlertDialog.Content
          onCloseAutoFocus={(event) => {
            if (!returnFocusTo) return;
            event.preventDefault();
            returnFocusTo.current?.focus();
          }}
          className="bg-surface text-text fixed top-1/2 left-1/2 z-30 flex w-[min(28rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-xl p-6 shadow-lg"
        >
          <AlertDialog.Title className="text-xl font-bold">{text(title)}</AlertDialog.Title>
          <AlertDialog.Description>
            {isValidElement(description) ? description : text(description)}
          </AlertDialog.Description>
          {children}
          <div className="flex flex-wrap justify-end gap-2">
            <AlertDialog.Cancel asChild>
              <Button variant="secondary">{text(cancelLabel)}</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button onClick={onConfirm} disabled={confirmDisabled}>
                {text(confirmLabel)}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
