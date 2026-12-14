import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient, valueOf } from "@wellkin/client";
import { type DescriptorOf, ErrorCode, newEntityId } from "@wellkin/core";
import {
  Button,
  ConfirmDialog,
  errorToastText,
  type FieldErrors,
  fieldErrorsFromFailure,
  FormField,
  toast,
  useClock,
  useText,
} from "@wellkin/core/web";
import { CircleAlert, LoaderCircle, TriangleAlert } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Link } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import { scaleChanges } from "../custom-scale.ts";
import { MAX_CUSTOM_MEASURES } from "../limits.ts";
import type { CustomMeasure } from "./display.ts";
import { goalsUsingQuery } from "./goals-using-query.ts";
import { limitReached } from "./limit-reached.ts";
import {
  checkDraft,
  draftOf,
  MEASURE_KINDS,
  type MeasureDraft,
  type MeasureKind,
  type MeasureSent,
  RULE_TEXT,
  SCALE,
} from "./measure-draft.ts";
import { MEASURES_KEY } from "./measures-query.ts";
import { ScaleFields } from "./scale-fields.tsx";
import { MEASURES_PATH, measurePath } from "./paths.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

const SELECT = "border-border-strong bg-surface text-text min-h-11 w-full rounded-lg border px-3";

export const dimensionText = (kind: MeasureKind): BiometricsText => ({
  key: `modules.biometrics.customMeasure.dimension.${kind}`,
});

export interface MeasureFormProps {
  /** The custom measure to edit; a new one is created without it. */
  measure?: CustomMeasure | undefined;
  /** Called once the server confirms, with the measure's id. */
  onSaved: (id: string) => void;
}

/**
 * Create or edit a custom measure: a name, one description and how it is assessed, a quantity of
 * one dimension or a scale. A quantity's dimension never changes, so editing shows it fixed; a
 * scale's bounds and end labels can change. New bounds start a new definition, so the form says
 * what that means and, when a goal uses the measure, warns before saving. Saved only once the
 * server confirms; a retry of a create reuses its id, so it is stored once.
 */
export function MeasureForm({ measure, onSaved }: MeasureFormProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const client = useClient();
  const clock = useClock();
  const queryClient = useQueryClient();
  const id = useId();
  const [draft, setDraft] = useState<MeasureDraft>(() => draftOf(measure));
  const [errors, setErrors] = useState<FieldErrors>({});
  // The create sent without a confirmed outcome: until the draft changes, saving resends it as it
  // was, id included, so the server stores the measure at most once.
  const [pending, setPending] = useState<string | null>(null);
  // An edit is saved in up to two parts, its text then its scale; after a failure, a retry sends
  // only what is not yet saved, against the version the saved part left.
  const saved = useRef<{ version: number; name: string; description: string } | null>(null);
  const goalsUsing = useQuery({
    ...goalsUsingQuery(client, measure?.id ?? ""),
    enabled: Boolean(measure?.scale),
  });

  const save = useMutation({
    mutationFn: async ({ createId, sent }: { createId: string | null; sent: MeasureSent }) => {
      if (!measure) {
        return valueOf(
          client.invoke("modules.biometrics.createMeasure", {
            id: createId ?? newEntityId(clock),
            name: sent.name,
            description: sent.description,
            ...(sent.scale ? { scale: sent.scale } : { dimension: sent.dimension }),
          }),
        );
      }
      const before = saved.current ?? measure;
      let result: CustomMeasure = measure;
      let version = before.version;
      if (sent.name !== before.name || sent.description !== before.description) {
        const edited = await valueOf(
          client.invoke("modules.biometrics.editMeasure", {
            id: measure.id,
            expectedVersion: version,
            ...(sent.name === before.name ? {} : { name: sent.name }),
            ...(sent.description === before.description ? {} : { description: sent.description }),
          }),
        );
        if (edited.origin !== "custom") throw new Error("An edited measure is custom");
        ({ version } = edited);
        result = edited;
        saved.current = { version, name: sent.name, description: sent.description };
      }
      if (sent.scale && measure.scale && scaleChanges(measure.scale, sent.scale) !== "none") {
        const changed = await valueOf(
          client.invoke("modules.biometrics.changeMeasureDefinition", {
            id: measure.id,
            expectedVersion: version,
            scale: sent.scale,
          }),
        );
        if (changed.origin !== "custom") throw new Error("A changed measure is custom");
        result = changed;
      }
      return result;
    },
    onSuccess: async (result) => {
      setPending(null);
      toast.success(
        measure
          ? ({ key: "modules.biometrics.customMeasure.saved" } satisfies BiometricsText)
          : ({ key: "modules.biometrics.customMeasure.created" } satisfies BiometricsText),
      );
      // A new definition changes the measure's values, charts and any goal on it.
      await queryClient.invalidateQueries(
        measure?.scale && result.definition !== measure.definition
          ? {}
          : { queryKey: MEASURES_KEY },
      );
      onSaved(result.id);
    },
    onError: (error, variables) => {
      const failure = error instanceof FailedResult ? error.failure : null;
      if (limitReached(failure)) {
        setPending(null);
        toast.error({
          key: "modules.biometrics.customMeasure.tooMany",
          values: { limit: String(MAX_CUSTOM_MEASURES) },
        } satisfies BiometricsText);
        return;
      }
      const fieldErrors = failure ? fieldErrorsFromFailure(failure, RULE_TEXT) : {};
      if (Object.keys(fieldErrors).length > 0) {
        setPending(null);
        setErrors(fieldErrors);
        return;
      }
      const code: ErrorCode = failure?.code ?? ErrorCode.Internal;
      if (code === ErrorCode.Conflict && measure) {
        toast.error(errorToastText(code), {
          onReload: () => void queryClient.invalidateQueries({ queryKey: MEASURES_KEY }),
        });
      } else {
        toast.error(errorToastText(code), { onRetry: () => save.mutate(variables) });
      }
    },
  });
  const saving = save.isPending;

  const edit = (change: Partial<MeasureDraft>) => {
    setDraft((current) => ({ ...current, ...change }));
    setPending(null);
  };

  const submit = () => {
    const checked = checkDraft(draft);
    setErrors("errors" in checked ? checked.errors : {});
    if ("errors" in checked) return;
    const createId = measure ? null : (pending ?? newEntityId(clock));
    setPending(createId);
    save.mutate({ createId, sent: checked.sent });
  };

  const scale = measure?.scale;
  const boundsChanged =
    scale !== null &&
    scale !== undefined &&
    (draft.min.trim() !== String(scale.min) || draft.max.trim() !== String(scale.max));
  const goalCount = boundsChanged ? (goalsUsing.data ?? 0) : 0;
  const descriptionError = errors.description;
  const title = measure
    ? say({ key: "modules.biometrics.customMeasure.editTitle" })
    : say({ key: "modules.biometrics.customMeasure.newTitle" });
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
        <h1 id={`${id}-title`} className="text-text-strong text-3xl">
          {title}
        </h1>
        {!measure && (
          <p className="text-text-muted">
            {say({ key: "modules.biometrics.customMeasure.intro" })}
          </p>
        )}
      </div>
      <fieldset disabled={saving} className="flex flex-col gap-4">
        <FormField
          label={{ key: "modules.biometrics.customMeasure.name" } satisfies BiometricsText}
          value={draft.name}
          error={errors.name}
          onChange={(event) => edit({ name: event.target.value })}
        />
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-description`} className="font-semibold">
            {say({ key: "modules.biometrics.customMeasure.description" })}
          </label>
          <textarea
            id={`${id}-description`}
            rows={3}
            value={draft.description}
            aria-invalid={descriptionError ? true : undefined}
            aria-describedby={`${id}-description-hint${descriptionError ? ` ${id}-description-error` : ""}`}
            className={`border-border-strong bg-surface text-text rounded-lg border px-3 py-2 ${descriptionError ? "border-error border-2" : ""}`}
            onChange={(event) => edit({ description: event.target.value })}
          />
          <p id={`${id}-description-hint`} className="text-text-muted text-sm">
            {say({ key: "modules.biometrics.customMeasure.descriptionHint" })}
          </p>
          {descriptionError && (
            <p
              id={`${id}-description-error`}
              className="text-error flex items-start gap-1 text-sm font-semibold"
            >
              <CircleAlert aria-hidden className="size-4 shrink-0" />
              {text(descriptionError)}
            </p>
          )}
        </div>
        {measure ? (
          <p>
            {draft.kind === SCALE
              ? say({ key: "modules.biometrics.customMeasure.scaleFixed" })
              : say({
                  key: "modules.biometrics.customMeasure.dimensionFixed",
                  values: { dimension: say(dimensionText(draft.kind)) },
                })}
          </p>
        ) : (
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-dimension`} className="font-semibold">
              {say({ key: "modules.biometrics.customMeasure.dimension" })}
            </label>
            <select
              id={`${id}-dimension`}
              aria-describedby={`${id}-dimension-hint`}
              className={SELECT}
              value={draft.kind}
              onChange={(event) =>
                edit({
                  kind: MEASURE_KINDS.find((kind) => kind === event.target.value) ?? draft.kind,
                })
              }
            >
              {MEASURE_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {say(dimensionText(kind))}
                </option>
              ))}
            </select>
            <p id={`${id}-dimension-hint`} className="text-text-muted text-sm">
              {say({ key: "modules.biometrics.customMeasure.dimensionHint" })}
            </p>
          </div>
        )}
        {draft.kind === SCALE && (
          <ScaleFields
            draft={draft}
            errors={errors}
            boundsHint={
              measure ? { key: "modules.biometrics.customMeasure.boundsHint" } : undefined
            }
            onChange={edit}
          />
        )}
        {goalCount > 0 && (
          <p className="flex items-start gap-2 font-semibold">
            <TriangleAlert aria-hidden className="text-warning mt-0.5 size-5 shrink-0" />
            {say(goalWarning(goalCount))}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-4">
          {goalCount > 0 ? (
            // Changing the range makes a goal unavailable: the user confirms it first.
            <ConfirmDialog
              trigger={
                <Button disabled={saving}>
                  {say({ key: "modules.biometrics.customMeasure.save" })}
                </Button>
              }
              title={
                {
                  key: "modules.biometrics.customMeasure.goalWarningTitle",
                } satisfies BiometricsText
              }
              description={goalWarning(goalCount)}
              confirmLabel={
                { key: "modules.biometrics.customMeasure.changeRange" } satisfies BiometricsText
              }
              onConfirm={submit}
            />
          ) : (
            <Button type="submit" disabled={saving}>
              {saving && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
              {saving && text({ key: "core.actions.saving" })}
              {!saving &&
                (measure
                  ? say({ key: "modules.biometrics.customMeasure.save" })
                  : say({ key: "modules.biometrics.customMeasure.create" }))}
            </Button>
          )}
          <Link
            to={measure ? measurePath(measure.id) : MEASURES_PATH}
            className="inline-flex min-h-11 items-center"
          >
            {text({ key: "core.actions.cancel" })}
          </Link>
        </div>
      </fieldset>
    </form>
  );
}

const goalWarning = (count: number): BiometricsText => ({
  key: "modules.biometrics.customMeasure.goalWarning",
  values: { count },
});
