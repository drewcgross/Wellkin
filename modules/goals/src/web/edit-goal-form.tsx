import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type Capabilities, FailedResult, useClient } from "@wellkin/client";
import { type DescriptorOf, ErrorCode, plainDateIn, type QuantityDisplay } from "@wellkin/core";
import {
  errorToastText,
  type FieldErrors,
  fieldErrorsFromFailure,
  FocusedTask,
  type FocusedTaskBack,
  FormField,
  toast,
  useClock,
  useLeaveTask,
  useText,
} from "@wellkin/core/web";
import { useState } from "react";
import type { GoalsMessages } from "../../messages.ts";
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
  /** Where the user started, which Cancel and saving return to. */
  back: FocusedTaskBack;
  /** Loads the goal as it is now, once a save finds it changed. */
  onReload: () => void;
}

/**
 * The target (in the user's unit) and deadline of an active goal, saved against the version
 * shown so a stale edit never overwrites newer data; only changed fields are sent. The
 * measurement and direction are shown but fixed. A goal changed or closed since keeps what the
 * user typed and offers Reload, which brings in the newer version: a field the user changed keeps
 * their value, the rest follow the goal. Closing is on the goal's page, away from Save.
 */
export function EditGoalForm({ goal, metric, display, prefs, back, onReload }: EditGoalFormProps) {
  const text = useText();
  const say = (descriptor: GoalsText) => text(descriptor);
  const client = useClient();
  const clock = useClock();
  const queryClient = useQueryClient();
  const leave = useLeaveTask();
  const [initial, setInitial] = useState(() => editDraftOf(goal, display));
  const [draft, setDraft] = useState(initial);
  const [version, setVersion] = useState(goal.version);
  if (goal.version !== version) {
    // Reloaded: the newer version becomes what the edit is measured and saved against.
    const reloaded = editDraftOf(goal, display);
    const kept = (field: keyof EditDraft) =>
      draft[field] === initial[field] ? reloaded[field] : draft[field];
    setVersion(goal.version);
    setInitial(reloaded);
    setDraft({ target: kept("target"), deadline: kept("deadline") });
  }
  const [errors, setErrors] = useState<FieldErrors>({});
  const today = () => plainDateIn(clock.now(), prefs.timeZone);

  const save = useMutation({
    mutationFn: (input: EditGoalInput) => editGoal(client, input),
    onSuccess: async () => {
      toast.success({ key: "modules.goals.edit.saved" } satisfies GoalsText);
      await invalidateGoals(queryClient);
      leave(back);
    },
    onError: (error, input) => {
      if (isStaleGoal(error)) {
        toast.error(errorToastText(ErrorCode.Conflict), {
          action: { kind: "reload", run: onReload },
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
      toast.error(errorToastText(failureCode(error)), {
        action: { kind: "retry", run: () => save.mutate(input) },
      });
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
      leave(back);
      return;
    }
    save.mutate({ id: goal.id, expectedVersion: goal.version, ...checked.changes });
  };
  const edit = (change: Partial<EditDraft>) => setDraft((current) => ({ ...current, ...change }));

  return (
    <FocusedTask
      heading={{ key: "modules.goals.edit.title" } satisfies GoalsText}
      back={back}
      dirty={draft.target !== initial.target || draft.deadline !== initial.deadline}
      saving={save.isPending}
      submitLabel={{ key: "core.actions.save" }}
      onSubmit={submit}
    >
      <div className="flex flex-col gap-1">
        <p className="font-semibold">{say({ key: "modules.goals.new.measurement" })}</p>
        <p>{metric.name}</p>
      </div>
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
    </FocusedTask>
  );
}
