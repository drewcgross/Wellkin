// How the group editor names what focus moves to: a control's `name`, or the routine a button previews.

export const GROUP_NAME = "name";
export const GROUP_DESCRIPTION = "description";
/** The button that adds routines. */
export const ADD_ROUTINES = "add-routines";

/** Marks the button that names a routine in the group. */
export const ROUTINE_IN_GROUP = "data-routine";

export const controlIn = (form: HTMLFormElement, target: string): HTMLElement | null =>
  form.querySelector<HTMLElement>(
    `[name="${CSS.escape(target)}"], [${ROUTINE_IN_GROUP}="${CSS.escape(target)}"]`,
  );

/** The same, or what adds routines when it has gone: a routine taken out, or finished. */
export const controlOrAdd = (form: HTMLFormElement, target: string): HTMLElement | null =>
  controlIn(form, target) ?? controlIn(form, ADD_ROUTINES);
