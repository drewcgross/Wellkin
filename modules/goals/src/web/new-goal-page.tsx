import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient } from "@wellkin/client";
import {
  type DescriptorOf,
  ErrorCode,
  formatDate,
  newEntityId,
  plainDateIn,
  quantityDisplay,
} from "@wellkin/core";
import {
  Button,
  errorToastText,
  type FieldErrors,
  fieldErrorsFromFailure,
  FormField,
  PageLoad,
  type PageQuery,
  toast,
  useClock,
  useText,
} from "@wellkin/core/web";
import { LoaderCircle } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { useNavigate } from "react-router";
import type { GoalsMessages } from "../../messages.ts";
import { Direction, GoalState } from "../goal-terms.ts";
import { type GoalMetric, isQuantityMetric, type Prefs } from "./display.ts";
import {
  checkDraft,
  type CreateGoalInput,
  type Draft,
  emptyDraft,
  goalRuleMessages,
  inferredDirection,
} from "./goal-draft.ts";
import {
  goalsQuery,
  invalidateGoals,
  latestValueQuery,
  metricsQuery,
  prefsQuery,
} from "./goals-query.ts";

type GoalsText = DescriptorOf<GoalsMessages>;

/**
 * New goal at `/goals/new` (spec #21 "Goals"). Composed from general capabilities, never a
 * UI-shaped one: the metrics, each one's latest value through its own values capability, and
 * the active goals (at most one per metric).
 */
export function NewGoalPage() {
  const client = useClient();
  const [metrics, active, prefs] = useQueries({
    queries: [metricsQuery(client), goalsQuery(client, GoalState.Active), prefsQuery(client)],
  });
  const latests = useQueries({
    queries: (metrics.data?.items ?? []).map((metric) => latestValueQuery(client, metric)),
  });
  const queries = [metrics, active, prefs, ...latests];
  const refetch = () => Promise.all(queries.map((query) => query.refetch()));
  let page: PageQuery<{ metrics: GoalMetric[]; prefs: Prefs }>;
  if (
    metrics.isSuccess &&
    active.isSuccess &&
    prefs.isSuccess &&
    latests.every((q) => q.isSuccess)
  ) {
    const activeGoalOf = new Map(active.data.items.map((goal) => [goal.metricId, goal.id]));
    const offered = metrics.data.items
      .map((metric, index) => ({
        ...metric,
        latest: latests[index]?.data ?? null,
        activeGoalId: activeGoalOf.get(metric.id) ?? null,
      }))
      .filter(isQuantityMetric);
    page = { status: "success", data: { metrics: offered, prefs: prefs.data }, refetch };
  } else {
    page = { status: queries.some((query) => query.isError) ? "error" : "pending", refetch };
  }
  return <PageLoad query={page}>{(data) => <NewGoalForm {...data} />}</PageLoad>;
}

/**
 * Pick a measure (each with its latest value; one with an active goal is disabled), a target in
 * the user's unit, the direction (inferred from the latest value, which the user can override,
 * or chosen when there is none) and an optional deadline. Saved only once the server confirms; a
 * retry of the same goal reuses its id, so it is stored once.
 */
function NewGoalForm({ metrics, prefs }: { metrics: GoalMetric[]; prefs: Prefs }) {
  const text = useText();
  const say = (descriptor: GoalsText) => text(descriptor);
  const client = useClient();
  const clock = useClock();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const id = useId();
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [errors, setErrors] = useState<FieldErrors>({});
  // The last goal sent without a confirmed outcome; until the draft changes, sending again
  // resends it as it was, id included, so the server stores it at most once.
  const [pending, setPending] = useState<CreateGoalInput | null>(null);
  const metric = metrics.find(({ id: metricId }) => metricId === draft.metricId);
  const display = metric ? quantityDisplay(metric, prefs.unitSystem) : null;
  const inferred = inferredDirection(metric, draft.target, display);
  const direction = draft.direction ?? inferred;
  const today = () => plainDateIn(clock.now(), prefs.timeZone);

  const create = useMutation({
    mutationFn: async (input: CreateGoalInput) => {
      const result = await client.invoke("modules.goals.createGoal", input);
      if (!result.ok) throw new FailedResult(result.error);
      return result.value;
    },
    onSuccess: async () => {
      setPending(null);
      toast.success({ key: "modules.goals.new.saved" } satisfies GoalsText);
      await invalidateGoals(queryClient);
      await navigate("/goals");
    },
    onError: (error, input) => {
      const failure = error instanceof FailedResult ? error.failure : null;
      const fieldErrors = failure
        ? fieldErrorsFromFailure(failure, goalRuleMessages(metric, display))
        : {};
      if (Object.keys(fieldErrors).length > 0) {
        // The server refused this goal, so a corrected one is a new goal with a new id.
        setPending(null);
        setErrors(fieldErrors);
        if (fieldErrors.metricId) void invalidateGoals(queryClient);
        return;
      }
      const code: ErrorCode = failure?.code ?? ErrorCode.Internal;
      toast.error(errorToastText(code), { onRetry: () => create.mutate(input) });
    },
  });
  const saving = create.isPending;

  const edit = (change: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...change }));
    setPending(null);
  };

  const submit = () => {
    if (pending) {
      create.mutate(pending);
      return;
    }
    const checked = checkDraft(draft, { metric, display, direction, today: today() });
    if ("errors" in checked) {
      setErrors(checked.errors);
      return;
    }
    setErrors({});
    const input = { id: newEntityId(clock), ...checked.goal };
    setPending(input);
    create.mutate(input);
  };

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
      <h1 id={`${id}-title`} className="text-3xl">
        {say({ key: "modules.goals.new.title" })}
      </h1>
      <fieldset disabled={saving} className="flex flex-col gap-6">
        <ChoiceGroup legend={say({ key: "modules.goals.new.measure" })} error={errors.metricId}>
          {metrics.length === 0 && (
            <p className="text-text-muted">{say({ key: "modules.goals.new.noMeasures" })}</p>
          )}
          {metrics.map((option) => {
            const optionDisplay = quantityDisplay(option, prefs.unitSystem);
            const taken = option.activeGoalId !== null;
            return (
              <Choice
                key={option.id}
                name={`${id}-metric`}
                label={option.name}
                detail={
                  taken
                    ? say({ key: "modules.goals.new.alreadyActive" })
                    : option.latest
                      ? say({
                          key: "modules.goals.new.latest",
                          values: {
                            value: optionDisplay.format(option.latest.value),
                            date: formatDate(new Date(option.latest.takenAt), prefs.timeZone),
                          },
                        })
                      : say({ key: "modules.goals.new.noReadings" })
                }
                disabled={taken}
                checked={draft.metricId === option.id}
                onChange={() => edit({ metricId: option.id, direction: null })}
              />
            );
          })}
        </ChoiceGroup>
        {metric && display && (
          <>
            <FormField
              className="w-48"
              label={{ key: "modules.goals.new.target" } satisfies GoalsText}
              unit={display.symbol}
              inputMode="decimal"
              autoComplete="off"
              value={draft.target}
              error={errors.target}
              onChange={(event) => edit({ target: event.target.value })}
            />
            <ChoiceGroup
              legend={say({ key: "modules.goals.new.direction" })}
              error={errors.direction}
              hint={
                metric.latest === null
                  ? say({ key: "modules.goals.new.directionManual" })
                  : inferred
                    ? say({
                        key: `modules.goals.new.directionInferred.${inferred}`,
                        values: { latest: display.format(metric.latest.value) },
                      })
                    : undefined
              }
            >
              <Choice
                name={`${id}-direction`}
                label={say({ key: "modules.goals.new.atMost" })}
                checked={direction === Direction.AtMost}
                onChange={() => edit({ direction: Direction.AtMost })}
              />
              <Choice
                name={`${id}-direction`}
                label={say({ key: "modules.goals.new.atLeast" })}
                checked={direction === Direction.AtLeast}
                onChange={() => edit({ direction: Direction.AtLeast })}
              />
            </ChoiceGroup>
            <FormField
              type="date"
              className="w-48"
              label={{ key: "modules.goals.new.deadline" } satisfies GoalsText}
              min={today()}
              value={draft.deadline}
              error={errors.deadline}
              onChange={(event) => edit({ deadline: event.target.value })}
            />
          </>
        )}
        <div>
          <Button type="submit" disabled={saving}>
            {saving && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
            {saving
              ? text({ key: "core.actions.saving" })
              : say({ key: "modules.goals.new.submit" })}
          </Button>
        </div>
      </fieldset>
    </form>
  );
}

interface ChoiceGroupProps {
  legend: string;
  hint?: string | undefined;
  error: FieldErrors[string];
  children: ReactNode;
}

/** A labelled radio group with an optional hint and an inline error, its accessible description. */
function ChoiceGroup({ legend, hint, error, children }: ChoiceGroupProps) {
  const text = useText();
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ");
  return (
    <fieldset aria-describedby={describedBy || undefined} className="flex flex-col gap-2">
      <legend className="mb-1 font-semibold">{legend}</legend>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-text-muted text-sm">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-error text-sm font-semibold">
          {text(error)}
        </p>
      )}
    </fieldset>
  );
}

interface ChoiceProps {
  name: string;
  label: string;
  detail?: string;
  disabled?: boolean;
  checked: boolean;
  onChange: () => void;
}

function Choice({ name, label, detail, disabled = false, checked, onChange }: ChoiceProps) {
  const id = useId();
  return (
    <label
      className={`flex min-h-11 items-center gap-3 ${disabled ? "text-text-muted cursor-not-allowed" : ""}`}
    >
      <input
        type="radio"
        className="accent-primary size-4"
        name={name}
        disabled={disabled}
        checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={detail ? `${id}-detail` : undefined}
        onChange={onChange}
      />
      <span className="flex flex-col">
        <span id={`${id}-label`} className="font-semibold">
          {label}
        </span>
        {detail && (
          <span id={`${id}-detail`} className="text-text-muted text-sm tabular-nums">
            {detail}
          </span>
        )}
      </span>
    </label>
  );
}
