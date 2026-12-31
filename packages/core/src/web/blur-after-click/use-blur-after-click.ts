import { type RefObject, useEffect } from "react";
import { flushSync } from "react-dom";

/** Tells that no click is coming from a press: the user has gone on to something else. */
const GONE_ON = ["mousedown", "keydown", "dragend", "contextmenu"] as const;

const isTextField = (target: EventTarget | null) =>
  target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;

/**
 * Within `area`, a text field left by a press is told so (its `onBlur`, and any around it) only as
 * the click arrives, just before what was clicked hears of it. A form reads a field as it is left,
 * and what that shows, hides or resizes would otherwise move the button from under the pointer
 * between press and release, and the click would miss. So everything the field changes waits, and
 * the button still acts on the form with the field's value in it. A field left any other way, or
 * by a press that ends in no click, is told at once.
 */
export function useBlurAfterClick(area: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const element = area.current;
    if (element === null) return undefined;
    let isPressed = false;
    let held: { field: HTMLElement; to: EventTarget | null } | null = null;

    const settle = () => {
      isPressed = false;
      if (held === null) return;
      const { field, to } = held;
      held = null;
      // The press may have ended in the field it left.
      if (!field.isConnected || field === document.activeElement) return;
      flushSync(() =>
        field.dispatchEvent(new FocusEvent("focusout", { bubbles: true, relatedTarget: to })),
      );
    };
    // A finger's press counts from here too, not from when it touches: the browser moves focus as
    // it turns the tap into a mouse press, after the finger is up.
    const press = (event: MouseEvent) => {
      isPressed = event.button === 0;
    };
    const release = () => {
      // The click follows in the same task, if there is one.
      if (isPressed) setTimeout(settle);
    };
    const click = (event: MouseEvent) => {
      settle();
      // A link to fix the value is gone once it is fixed, and must not be followed.
      if (event.target instanceof Node && !event.target.isConnected) event.preventDefault();
    };
    // Picking from a list ends its press unseen. A text field's own change comes as it is left.
    const change = (event: Event) => {
      if (!isTextField(event.target)) settle();
    };
    const hold = (event: FocusEvent) => {
      if (!isPressed || !isTextField(event.target)) return;
      event.stopPropagation();
      held = { field: event.target as HTMLElement, to: event.relatedTarget };
    };

    for (const type of GONE_ON) window.addEventListener(type, settle, true);
    window.addEventListener("change", change, true);
    window.addEventListener("blur", settle);
    window.addEventListener("mousedown", press, true);
    window.addEventListener("mouseup", release, true);
    window.addEventListener("click", click, true);
    element.addEventListener("focusout", hold, true);
    return () => {
      for (const type of GONE_ON) window.removeEventListener(type, settle, true);
      window.removeEventListener("change", change, true);
      window.removeEventListener("blur", settle);
      window.removeEventListener("mousedown", press, true);
      window.removeEventListener("mouseup", release, true);
      window.removeEventListener("click", click, true);
      element.removeEventListener("focusout", hold, true);
    };
  }, [area]);
}
