import { LoaderCircle } from "lucide-react";
import { type ReactNode, useId } from "react";
import { useLocation, useNavigate } from "react-router";
import type { CoreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf, TextDescriptor } from "../../text/translator.ts";
import { Button } from "../button/button.tsx";
import { ButtonLink } from "../button/button-link.tsx";
import { BackLink, type Destination } from "../link/back-link.tsx";
import { LEAVE_ON_PURPOSE, UnsavedChangesGuard } from "../save-bar/unsaved-changes-guard.tsx";
import { useText } from "../text/text.tsx";
import { useDeclareFocusedTask } from "./focused-task-context.tsx";

type CoreText = DescriptorOf<CoreCatalogue>;

/** Where the user started: the page the task returns to, named for the way back. */
export type FocusedTaskBack = Destination;

/** The history state key under which a task's origin travels with the link that starts it. */
const RETURN_TO = "returnTo";

const isDestination = (value: unknown): value is Destination =>
  typeof value === "object" &&
  value !== null &&
  "to" in value &&
  "label" in value &&
  typeof value.label === "object" &&
  value.label !== null &&
  "key" in value.label &&
  typeof value.label.key === "string";

/** The view's own history state, without what reaching it or leaving a task added. */
function viewState(state: unknown): Record<string, unknown> | undefined {
  if (typeof state !== "object" || state === null) return undefined;
  const kept = Object.entries(state).filter(
    ([key]) => key !== RETURN_TO && !(key in LEAVE_ON_PURPOSE),
  );
  return kept.length > 0 ? Object.fromEntries(kept) : undefined;
}

/**
 * History state for a link that starts a focused task from this page, named `label`: the task
 * returns here, to the view as the user left it, on Cancel and wherever its result belongs here.
 */
export function useStartTaskHere(label: TextDescriptor): { [RETURN_TO]: Destination } {
  const { pathname, search, state } = useLocation();
  return { [RETURN_TO]: { to: { pathname, search }, state: viewState(state), label } };
}

/**
 * Where the task returns: the page it was started from, or `fallback` when it was opened from
 * an address, such as a bookmark, with no page before it.
 */
export function useTaskOrigin(fallback: Destination): Destination {
  const { state } = useLocation();
  const origin =
    typeof state === "object" && state !== null && "returnTo" in state ? state.returnTo : undefined;
  return isDestination(origin) ? origin : fallback;
}

export interface FocusedTaskProps {
  /** Names the task ("New check-in"): the page's h2, and what the unsaved-changes warning names. */
  heading: TextDescriptor;
  /** A sentence under the heading, when the task needs one. */
  intro?: TextDescriptor | undefined;
  /** Where the user started, from `useTaskOrigin`: the way back above the heading, and Cancel. */
  back: FocusedTaskBack;
  /** The fields differ from where they started: leaving asks first. */
  dirty: boolean;
  /** The save is in flight: the fields and actions wait for it. */
  saving: boolean;
  /** The primary action's label ("Save check-in"). */
  submitLabel: TextDescriptor;
  onSubmit: () => void;
  /** Stands in for the submit button when saving asks first, such as a confirmation's trigger. */
  submit?: ReactNode;
  /** The fields, in the order the user thinks of them. */
  children: ReactNode;
}

/**
 * One bigger task on its own page, such as creating or editing an item: a way back to where the
 * user started, the task's heading, its fields in one column at a form's reading width, then the
 * primary action with Cancel. On a narrow screen the actions stay in reach at the bottom of the
 * screen while the fields scroll. Unsaved changes are protected: leaving any other way asks first,
 * while Cancel is an explicit discard and leaves at once. Leave after saving with `useLeaveTask`.
 * Its submit is the view's primary action. While it shows, the navigation around it recedes
 * (`FocusedTaskProvider`).
 */
export function FocusedTask({
  heading,
  intro,
  back,
  dirty,
  saving,
  submitLabel,
  onSubmit,
  submit,
  children,
}: FocusedTaskProps) {
  const text = useText();
  const id = useId();
  useDeclareFocusedTask();
  return (
    <div className="flex max-w-xl flex-col gap-2">
      <BackLink back={back} />
      <form
        noValidate
        aria-labelledby={`${id}-heading`}
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <div className="flex flex-col gap-1">
          <h2 id={`${id}-heading`} className="text-3xl">
            {text(heading)}
          </h2>
          {intro && <p className="text-text-muted">{text(intro)}</p>}
        </div>
        <fieldset disabled={saving} className="flex min-w-0 flex-col gap-4">
          {children}
        </fieldset>
        <div className="border-border bg-bg sticky bottom-0 flex flex-wrap items-center gap-3 border-t py-3 sm:static sm:border-0 sm:pt-2 sm:pb-0">
          {submit ?? (
            <Button type="submit" disabled={saving}>
              {saving && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
              {saving ? text({ key: "core.actions.saving" } satisfies CoreText) : text(submitLabel)}
            </Button>
          )}
          <ButtonLink to={back.to} state={leavingFor(back)} variant="secondary">
            {text({ key: "core.actions.cancel" } satisfies CoreText)}
          </ButtonLink>
        </div>
      </form>
      <UnsavedChangesGuard dirty={dirty} page={heading} />
    </div>
  );
}

/** History state for leaving a task on purpose for `back`, as the user left that view. */
const leavingFor = (back: Destination) => ({ ...viewState(back.state), ...LEAVE_ON_PURPOSE });

/**
 * Leaves a focused task once it is saved, for where its result shows: the page it was started
 * from, or another, such as a new item's own page. Never asks first.
 */
export function useLeaveTask(): (to: string | Destination) => void {
  const navigate = useNavigate();
  return (to) =>
    void (typeof to === "string"
      ? navigate(to, { state: LEAVE_ON_PURPOSE })
      : navigate(to.to, { state: leavingFor(to) }));
}
