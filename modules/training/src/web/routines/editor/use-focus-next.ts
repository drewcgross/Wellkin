import { type RefObject, useEffect, useState } from "react";
import { partsOf } from "./unusable-text.ts";

/** The control named `target` in the form, or the step it belongs to when it has none. */
function controlOf(form: HTMLFormElement, target: string): HTMLElement | null {
  const named = form.querySelector<HTMLElement>(`[name="${CSS.escape(target)}"]`);
  return (
    named ?? form.querySelector<HTMLElement>(`[data-step="${CSS.escape(partsOf(target).id)}"]`)
  );
}

/** Moves focus to a field or a step of `form` once the change that shows it is on the page. */
export function useFocusNext(form: RefObject<HTMLFormElement | null>) {
  const [next, setNext] = useState<{ target: string } | null>(null);
  useEffect(() => {
    if (next === null || form.current === null) return;
    const control = controlOf(form.current, next.target);
    control?.focus();
    control?.scrollIntoView({ block: "nearest" });
  }, [next, form]);
  return (target: string) => setNext({ target });
}
