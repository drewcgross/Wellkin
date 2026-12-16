import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient, valueOf } from "@wellkin/client";
import { ErrorCode, newEntityId } from "@wellkin/core";
import {
  Button,
  ConfirmDialog,
  errorToastText,
  type FieldErrors,
  fieldErrorsFromFailure,
  FormField,
  Select,
  toast,
  useClock,
  useText,
} from "@wellkin/core/web";
import { CircleAlert, LoaderCircle, TriangleAlert } from "lucide-react";
import { useId, useRef, useState } from "react";
import { Link } from "react-router";
import { scaleChanges } from "../custom-scale.ts";
import { MAX_CUSTOM_MEASUREMENTS } from "../limits.ts";
import type { CustomMeasurement } from "./display.ts";
import { goalsUsingQuery } from "./goals-using-query.ts";
import { limitReached } from "./limit-reached.ts";
import {
  checkDraft,
  draftOf,
  MEASUREMENT_KINDS,
  type MeasurementDraft,
  type MeasurementKind,
  type MeasurementSent,
  RULE_TEXT,
  SCALE,
} from "./measurement-draft.ts";
import { MEASUREMENTS_KEY } from "./measurements-query.ts";
import { ScaleFields } from "./scale-fields.tsx";
import { MEASUREMENTS_PATH, measurementPath } from "./paths.ts";
import { type BiometricsText, useBiometricsText } from "./biometrics-text.ts";

export const dimensionText = (kind: MeasurementKind): BiometricsText => ({
  key: `modules.biometrics.customMeasurement.dimension.${kind}`,
});

export interface MeasurementFormProps {
  /** The custom measurement to edit; a new one is created without it. */
  measurement?: CustomMeasurement | undefined;
  /** Called once the server confirms, with the measurement's id. */
  onSaved: (id: string) => void;
}

/**
 * Create or edit a custom measurement: a name, one description and how it is assessed, a quantity of
 * one dimension or a scale. A quantity's dimension never changes, so editing shows it fixed; a
 * scale's bounds and end labels can change. New bounds start a new definition, so the form says
 * what that means and, when a goal uses the measurement, warns before saving. Saved only once the
 * server confirms; a retry of a create reuses its id, so it is stored once.
 */
export function MeasurementForm({ measurement, onSaved }: MeasurementFormProps) {
  const text = useText();
  const say = useBiometricsText();
  const client = useClient();
  const clock = useClock();
  const queryClient = useQueryClient();
  const id = useId();
  const [draft, setDraft] = useState<MeasurementDraft>(() => draftOf(measurement));
  const [errors, setErrors] = useState<FieldErrors>({});
  // The create sent without a confirmed outcome: until the draft changes, saving resends it as it
  // was, id included, so the server stores the measurement at most once.
  const [pending, setPending] = useState<string | null>(null);
  // An edit is saved in up to two parts, its text then its scale; after a failure, a retry sends
  // only what is not yet saved, against the version the saved part left.
  const saved = useRef<{ version: number; name: string; description: string } | null>(null);
  const goalsUsing = useQuery({
    ...goalsUsingQuery(client, measurement?.id ?? ""),
    enabled: Boolean(measurement?.scale),
  });

  const save = useMutation({
    mutationFn: async ({ createId, sent }: { createId: string | null; sent: MeasurementSent }) => {
      if (!measurement) {
        return valueOf(
          client.invoke("modules.biometrics.createMeasurement", {
            id: createId ?? newEntityId(clock),
            name: sent.name,
            description: sent.description,
            ...(sent.scale ? { scale: sent.scale } : { dimension: sent.dimension }),
          }),
        );
      }
      const before = saved.current ?? measurement;
      let result: CustomMeasurement = measurement;
      let version = before.version;
      if (sent.name !== before.name || sent.description !== before.description) {
        const edited = await valueOf(
          client.invoke("modules.biometrics.editMeasurement", {
            id: measurement.id,
            expectedVersion: version,
            ...(sent.name === before.name ? {} : { name: sent.name }),
            ...(sent.description === before.description ? {} : { description: sent.description }),
          }),
        );
        if (edited.origin !== "custom") throw new Error("An edited measurement is custom");
        ({ version } = edited);
        result = edited;
        saved.current = { version, name: sent.name, description: sent.description };
      }
      if (
        sent.scale &&
        measurement.scale &&
        scaleChanges(measurement.scale, sent.scale) !== "none"
      ) {
        const changed = await valueOf(
          client.invoke("modules.biometrics.changeMeasurementDefinition", {
            id: measurement.id,
            expectedVersion: version,
            scale: sent.scale,
          }),
        );
        if (changed.origin !== "custom") throw new Error("A changed measurement is custom");
        result = changed;
      }
      return result;
    },
    onSuccess: async (result) => {
      setPending(null);
      toast.success(
        measurement
          ? ({ key: "modules.biometrics.customMeasurement.saved" } satisfies BiometricsText)
          : ({ key: "modules.biometrics.customMeasurement.created" } satisfies BiometricsText),
      );
      // A new definition changes the measurement's values, charts and any goal on it.
      await queryClient.invalidateQueries(
        measurement?.scale && result.definition !== measurement.definition
          ? {}
          : { queryKey: MEASUREMENTS_KEY },
      );
      onSaved(result.id);
    },
    onError: (error, variables) => {
      const failure = error instanceof FailedResult ? error.failure : null;
      if (limitReached(failure)) {
        setPending(null);
        toast.error({
          key: "modules.biometrics.customMeasurement.tooMany",
          values: { limit: String(MAX_CUSTOM_MEASUREMENTS) },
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
      if (code === ErrorCode.Conflict && measurement) {
        toast.error(errorToastText(code), {
          onReload: () => void queryClient.invalidateQueries({ queryKey: MEASUREMENTS_KEY }),
        });
      } else {
        toast.error(errorToastText(code), { onRetry: () => save.mutate(variables) });
      }
    },
  });
  const saving = save.isPending;

  const edit = (change: Partial<MeasurementDraft>) => {
    setDraft((current) => ({ ...current, ...change }));
    setPending(null);
  };

  const submit = () => {
    const checked = checkDraft(draft);
    setErrors("errors" in checked ? checked.errors : {});
    if ("errors" in checked) return;
    const createId = measurement ? null : (pending ?? newEntityId(clock));
    setPending(createId);
    save.mutate({ createId, sent: checked.sent });
  };

  const scale = measurement?.scale;
  const boundsChanged =
    scale !== null &&
    scale !== undefined &&
    (draft.min.trim() !== String(scale.min) || draft.max.trim() !== String(scale.max));
  const goalCount = boundsChanged ? (goalsUsing.data ?? 0) : 0;
  const descriptionError = errors.description;
  const title = measurement
    ? say({ key: "modules.biometrics.customMeasurement.editTitle" })
    : say({ key: "modules.biometrics.customMeasurement.newTitle" });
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
        <h2 id={`${id}-title`} className="text-2xl">
          {title}
        </h2>
        {!measurement && (
          <p className="text-text-muted">
            {say({ key: "modules.biometrics.customMeasurement.intro" })}
          </p>
        )}
      </div>
      <fieldset disabled={saving} className="flex flex-col gap-4">
        <FormField
          label={{ key: "modules.biometrics.customMeasurement.name" } satisfies BiometricsText}
          value={draft.name}
          error={errors.name}
          onChange={(event) => edit({ name: event.target.value })}
        />
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-description`} className="font-semibold">
            {say({ key: "modules.biometrics.customMeasurement.description" })}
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
            {say({ key: "modules.biometrics.customMeasurement.descriptionHint" })}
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
        {measurement ? (
          <p>
            {draft.kind === SCALE
              ? say({ key: "modules.biometrics.customMeasurement.scaleFixed" })
              : say({
                  key: "modules.biometrics.customMeasurement.dimensionFixed",
                  values: { dimension: say(dimensionText(draft.kind)) },
                })}
          </p>
        ) : (
          <div className="flex flex-col gap-1">
            <label htmlFor={`${id}-dimension`} className="font-semibold">
              {say({ key: "modules.biometrics.customMeasurement.dimension" })}
            </label>
            <Select
              id={`${id}-dimension`}
              aria-describedby={`${id}-dimension-hint`}
              value={draft.kind}
              onChange={(event) =>
                edit({
                  kind: MEASUREMENT_KINDS.find((kind) => kind === event.target.value) ?? draft.kind,
                })
              }
            >
              {MEASUREMENT_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {say(dimensionText(kind))}
                </option>
              ))}
            </Select>
            <p id={`${id}-dimension-hint`} className="text-text-muted text-sm">
              {say({ key: "modules.biometrics.customMeasurement.dimensionHint" })}
            </p>
          </div>
        )}
        {draft.kind === SCALE && (
          <ScaleFields
            draft={draft}
            errors={errors}
            boundsHint={
              measurement ? { key: "modules.biometrics.customMeasurement.boundsHint" } : undefined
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
                  {say({ key: "modules.biometrics.customMeasurement.save" })}
                </Button>
              }
              title={
                {
                  key: "modules.biometrics.customMeasurement.goalWarningTitle",
                } satisfies BiometricsText
              }
              description={goalWarning(goalCount)}
              confirmLabel={
                { key: "modules.biometrics.customMeasurement.changeRange" } satisfies BiometricsText
              }
              onConfirm={submit}
            />
          ) : (
            <Button type="submit" disabled={saving}>
              {saving && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
              {saving && text({ key: "core.actions.saving" })}
              {!saving &&
                (measurement
                  ? say({ key: "modules.biometrics.customMeasurement.save" })
                  : say({ key: "modules.biometrics.customMeasurement.create" }))}
            </Button>
          )}
          <Link
            to={measurement ? measurementPath(measurement.id) : MEASUREMENTS_PATH}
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
  key: "modules.biometrics.customMeasurement.goalWarning",
  values: { count },
});
