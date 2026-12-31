// The native modals open now, the latest on top. Each makes all outside it inert and shades it,
// so what must stay usable over them, the toasts, moves into the top one.
const open: HTMLDialogElement[] = [];
const listeners = new Set<() => void>();

const tell = () => {
  for (const listener of listeners) listener();
};

/** Notes that `dialog` shows as a modal; returns what notes that it no longer does. */
export function modalOpened(dialog: HTMLDialogElement): () => void {
  open.push(dialog);
  tell();
  return () => {
    open.splice(open.indexOf(dialog), 1);
    tell();
  };
}

/** Keeps `element`, a manual popover, shown in the top modal, or in the page's body without one. */
export function keepOnTop(element: HTMLElement): () => void {
  const move = () => {
    const top = open.at(-1) ?? document.body;
    if (element.parentElement === top) return;
    top.append(element);
    // Moving a popover closes it.
    element.showPopover();
  };
  listeners.add(move);
  move();
  return () => {
    listeners.delete(move);
    element.remove();
  };
}
