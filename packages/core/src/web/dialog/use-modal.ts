import { type KeyboardEvent, type SyntheticEvent, useEffect, useLayoutEffect, useRef } from "react";
import { modalOpened } from "./open-modals.ts";

/**
 * Shows a native `<dialog>` as a modal while it is rendered, and gives focus back to what opened
 * it once it is gone. Spread the result onto the `<dialog>`.
 */
export function useModal(onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  const closed = useRef<(() => void) | null>(null);

  // A layout effect is undone while the dialog is still in the document, so the toasts it holds
  // move out before it goes, and are never away.
  useLayoutEffect(() => () => closed.current?.(), []);

  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement;
    if (dialog === null) return undefined;
    dialog.showModal();
    closed.current = modalOpened(dialog);
    return () => {
      dialog.close();
      // The dialog is already out of the document here, so the browser can't restore focus.
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);

  return {
    ref,
    // Esc is handled here as well as by the browser's cancel (a phone's Back), so it works the
    // same whatever sends it. Either way the owner decides: it stops rendering the dialog. One
    // already used inside, by a dialog opened from this one or a search it cleared, isn't for this.
    onKeyDown: (event: KeyboardEvent<HTMLDialogElement>) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      onClose();
    },
    onCancel: (event: SyntheticEvent<HTMLDialogElement>) => {
      event.preventDefault();
      onClose();
    },
  };
}
