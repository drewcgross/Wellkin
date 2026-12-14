import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient } from "@wellkin/client";
import { type DescriptorOf, Dimension, ErrorCode, newEntityId } from "@wellkin/core";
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
import { CircleAlert, LoaderCircle } from "lucide-react";
import { useId, useState } from "react";
import { Link } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import { CUSTOM_DIMENSIONS, type CustomDimension } from "../custom-quantity.ts";
import { descriptionViolation, MeasureRule, nameViolation } from "../measure-text.ts";
import type { CustomMeasure } from "./display.ts";
import { MEASURES_KEY } from "./measures-query.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

const SELECT = "border-border-strong bg-surface text-text min-h-11 w-full rounded-lg border px-3";

const RULE_TEXT = {
  name: {
    [MeasureRule.Required]: { key: "modules.biometrics.customMeasure.nameRequired" },
    [MeasureRule.TooLong]: { key: "modules.biometrics.customMeasure.nameTooLong" },
  },
  description: {
    [MeasureRule.TooLong]: { key: "modules.biometrics.customMeasure.descriptionTooLong" },
  },
} as const satisfies Record<string, Partial<Record<MeasureRule, BiometricsText>>>;

export const dimensionText = (dimension: CustomDimension): BiometricsText => ({
  key: `modules.biometrics.customMeasure.dimension.${dimension}`,
});

interface Draft {
  name: string;
  description: string;
  /** Never a derived measure's dimension: those values are only calculated. */
  dimension: CustomDimension;
}

export interface MeasureFormProps {
  /** The custom measure to edit; a new one is created without it. */
  measure?: CustomMeasure | undefined;
  /** Called once the server confirms, with the measure's id. */
  onSaved: (id: string) => void;
}

/**
 * Create or edit a custom measure (spec #51 "Custom measures"): a name, one description and, when
 * new, the dimension of its values. The dimension never changes once created, so editing shows it
 * fixed. Saved only once the server confirms; a retry of a create reuses its id, so it is stored
 * once.
 */
export function MeasureForm({ measure, onSaved }: MeasureFormProps) {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const client = useClient();
  const clock = useClock();
  const queryClient = useQueryClient();
  const id = useId();
  const [draft, setDraft] = useState<Draft>(() => ({
    name: measure?.name ?? "",
    description: measure?.description ?? "",
    dimension: measure?.dimension ?? Dimension.Mass,
  }));
  const [errors, setErrors] = useState<FieldErrors>({});
  // The create sent without a confirmed outcome: until the draft changes, saving resends it as it
  // was, id included, so the server stores the measure at most once.
  const [pending, setPending] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async ({ createId, sent }: { createId: string | null; sent: Draft }) => {
      const result = measure
        ? await client.invoke("modules.biometrics.editMeasure", {
            id: measure.id,
            expectedVersion: measure.version,
            ...(sent.name === measure.name ? {} : { name: sent.name }),
            ...(sent.description === measure.description ? {} : { description: sent.description }),
          })
        : await client.invoke("modules.biometrics.createMeasure", {
            id: createId ?? newEntityId(clock),
            ...sent,
          });
      if (!result.ok) throw new FailedResult(result.error);
      return result.value;
    },
    onSuccess: async (saved) => {
      setPending(null);
      toast.success(
        measure
          ? ({ key: "modules.biometrics.customMeasure.saved" } satisfies BiometricsText)
          : ({ key: "modules.biometrics.customMeasure.created" } satisfies BiometricsText),
      );
      await queryClient.invalidateQueries({ queryKey: MEASURES_KEY });
      onSaved(saved.id);
    },
    onError: (error, variables) => {
      const failure = error instanceof FailedResult ? error.failure : null;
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

  const edit = (change: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...change }));
    setPending(null);
  };

  const submit = () => {
    const nameRule = nameViolation(draft.name);
    const descriptionRule = descriptionViolation(draft.description);
    const checked: FieldErrors = {
      ...(nameRule ? { name: RULE_TEXT.name[nameRule] } : {}),
      ...(descriptionRule ? { description: RULE_TEXT.description[MeasureRule.TooLong] } : {}),
    };
    setErrors(checked);
    if (Object.keys(checked).length > 0) return;
    const createId = measure ? null : (pending ?? newEntityId(clock));
    setPending(createId);
    save.mutate({ createId, sent: draft });
  };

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
        <h1 id={`${id}-title`} className="text-3xl">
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
            {say({
              key: "modules.biometrics.customMeasure.dimensionFixed",
              values: { dimension: say(dimensionText(measure.dimension)) },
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
              value={draft.dimension}
              onChange={(event) =>
                edit({
                  dimension:
                    CUSTOM_DIMENSIONS.find((value) => value === event.target.value) ??
                    draft.dimension,
                })
              }
            >
              {CUSTOM_DIMENSIONS.map((dimension) => (
                <option key={dimension} value={dimension}>
                  {say(dimensionText(dimension))}
                </option>
              ))}
            </select>
            <p id={`${id}-dimension-hint`} className="text-text-muted text-sm">
              {say({ key: "modules.biometrics.customMeasure.dimensionHint" })}
            </p>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={saving}>
            {saving && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
            {saving && text({ key: "core.actions.saving" })}
            {!saving &&
              (measure
                ? say({ key: "modules.biometrics.customMeasure.save" })
                : say({ key: "modules.biometrics.customMeasure.create" }))}
          </Button>
          <Link
            to={measure ? `/biometrics/${measure.id}` : "/biometrics"}
            className="inline-flex min-h-11 items-center"
          >
            {text({ key: "core.actions.cancel" })}
          </Link>
        </div>
      </fieldset>
    </form>
  );
}
