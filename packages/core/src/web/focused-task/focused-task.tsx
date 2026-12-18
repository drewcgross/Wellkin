import { ChevronLeft, LoaderCircle } from "lucide-react";
import { type ReactNode, useId } from "react";
import { Link, useNavigate } from "react-router";
import type { CoreCatalogue } from "../../text/core-catalogue.ts";
import type { DescriptorOf, TextDescriptor } from "../../text/translator.ts";
import { Button } from "../button/button.tsx";
import { ButtonLink } from "../button/button-link.tsx";
import { LEAVE_ON_PURPOSE, UnsavedChangesGuard } from "../save-bar/unsaved-changes-guard.tsx";
import { useText } from "../text/text.tsx";

type CoreText = DescriptorOf<CoreCatalogue>;

export interface FocusedTaskBack {
  /** Where the user started: the page the task returns to on Cancel. */
  to: string;
  /** Names that page, for the way back above the heading. */
  label: TextDescriptor;
}

export interface FocusedTaskProps {
  /** Names the task ("New check-in"): the page's h2, and what the unsaved-changes warning names. */
  heading: TextDescriptor;
  /** A sentence under the heading, when the task needs one. */
  intro?: TextDescriptor | undefined;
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
  return (
    <div className="flex max-w-xl flex-col gap-2">
      <Link
        to={back.to}
        className="text-text-muted hover:text-text inline-flex min-h-11 items-center gap-1 self-start no-underline"
      >
        <ChevronLeft aria-hidden className="size-4" />
        {text(back.label)}
      </Link>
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
          <ButtonLink to={back.to} state={LEAVE_ON_PURPOSE} variant="secondary">
            {text({ key: "core.actions.cancel" } satisfies CoreText)}
          </ButtonLink>
        </div>
      </form>
      <UnsavedChangesGuard dirty={dirty} page={heading} />
    </div>
  );
}

/** Leaves a focused task once it is saved, for the page its result shows on: never asks first. */
export function useLeaveTask(): (to: string) => void {
  const navigate = useNavigate();
  return (to) => void navigate(to, { state: LEAVE_ON_PURPOSE });
}
