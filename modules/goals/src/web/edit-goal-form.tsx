import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type Capabilities, FailedResult, useClient } from "@wellkin/client";
import { type DescriptorOf, ErrorCode, plainDateIn, type QuantityDisplay } from "@wellkin/core";
import {
  Button,
  errorToastText,
  type FieldErrors,
  fieldErrorsFromFailure,
  FormField,
  toast,
  useClock,
  useText,
} from "@wellkin/core/web";
import { LoaderCircle } from "lucide-react";
import { useId, useState } from "react";
import { Link, useNavigate } from "react-router";
import type { GoalsMessages } from "../../messages.ts";
import { CloseGoalDialog } from "./close-goal-dialog.tsx";
import type { Goal, Prefs } from "./display.ts";
import { checkEdit, editDraftOf, type EditDraft } from "./edit-draft.ts";
import { editGoal, type EditGoalInput, failureCode, isStaleGoal } from "./goal-change.ts";
import { goalRuleMessages } from "./goal-draft.ts";
import { invalidateGoals } from "./goals-query.ts";

type GoalsText = DescriptorOf<GoalsMessages>;
type Metric = Capabilities["core.metrics.list"]["output"]["items"][number];

export interface EditGoalFormProps {
  /** An active goal whose metric is available. */
  goal: Goal;
  metric: Metric;
  display: QuantityDisplay;
  prefs: Prefs;
}

/**
 * The target (in the user's unit) and deadline of an active goal, saved against the version
 * shown so a stale edit never overwrites newer data; only changed fields are sent. The direction
 * is shown but fixed. Closing asks first.
 */
export function EditGoalForm({ goal, metric, display, prefs }: EditGoalFormProps) {
  const text = useText();
  const say = (descriptor: GoalsText) => text(descriptor);
  const client = useClient();
  const clock = useClock();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const id = useId();
  const [initial] = useState(() => editDraftOf(goal, display));
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const today = () => plainDateIn(clock.now(), prefs.timeZone);
  const goalPath = `/goals/${goal.id}`;

  const save = useMutation({
    mutationFn: (input: EditGoalInput) => editGoal(client, input),
    onSuccess: async () => {
      toast.success({ key: "modules.goals.edit.saved" } satisfies GoalsText);
      await invalidateGoals(queryClient);
      await navigate(goalPath);
    },
    onError: (error, input) => {
      if (isStaleGoal(error)) {
        toast.error(errorToastText(ErrorCode.Conflict), {
          onReload: () => void invalidateGoals(queryClient),
        });
        return;
      }
      const fieldErrors =
        error instanceof FailedResult
          ? fieldErrorsFromFailure(error.failure, goalRuleMessages(metric, display))
          : {};
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        return;
      }
      toast.error(errorToastText(failureCode(error)), { onRetry: () => save.mutate(input) });
    },
  });

  const submit = () => {
    const checked = checkEdit(draft, initial, { metric, display, today: today() });
    if ("errors" in checked) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    if (Object.keys(checked.changes).length === 0) {
      void navigate(goalPath);
      return;
    }
    save.mutate({ id: goal.id, expectedVersion: goal.version, ...checked.changes });
  };
  const edit = (change: Partial<EditDraft>) => setDraft((current) => ({ ...current, ...change }));

  return (
    <form
      noValidate
      aria-labelledby={`${id}-title`}
      className="flex max-w-xl flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="flex flex-col gap-1">
        <h1 id={`${id}-title`} className="text-3xl">
          {say({ key: "modules.goals.edit.title" })}
        </h1>
        <p className="text-text-muted text-lg">{metric.name}</p>
      </div>
      <fieldset disabled={save.isPending} className="flex flex-col gap-6">
        <FormField
          className="w-48"
          label={{ key: "modules.goals.new.target" } satisfies GoalsText}
          unit={display.symbol}
          inputMode={display.bounds ? "numeric" : "decimal"}
          autoComplete="off"
          value={draft.target}
          error={errors.target}
          onChange={(event) => edit({ target: event.target.value })}
        />
        <div className="flex flex-col gap-1">
          <p className="font-semibold">{say({ key: "modules.goals.new.direction" })}</p>
          <p>
            {say({
              key:
                goal.direction === "at_most"
                  ? "modules.goals.new.atMost"
                  : "modules.goals.new.atLeast",
            })}
          </p>
          <p className="text-text-muted text-sm">
            {say({ key: "modules.goals.edit.directionFixed" })}
          </p>
        </div>
        <FormField
          type="date"
          className="w-48"
          label={{ key: "modules.goals.new.deadline" } satisfies GoalsText}
          hint={{ key: "modules.goals.edit.deadlineHint" } satisfies GoalsText}
          min={today()}
          value={draft.deadline}
          error={errors.deadline}
          onChange={(event) => edit({ deadline: event.target.value })}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit">
            {save.isPending && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
            {text({ key: save.isPending ? "core.actions.saving" : "core.actions.save" })}
          </Button>
          <Link
            to={goalPath}
            className="border-border-strong text-text inline-flex min-h-11 items-center rounded-lg border px-4 font-semibold no-underline"
          >
            {text({ key: "core.actions.cancel" })}
          </Link>
          <CloseGoalDialog
            goal={goal}
            trigger={
              <Button variant="secondary" className="ml-auto">
                {say({ key: "modules.goals.close.action" })}
              </Button>
            }
            onClosed={() => void navigate("/goals?tab=past")}
          />
        </div>
      </fieldset>
    </form>
  );
}
