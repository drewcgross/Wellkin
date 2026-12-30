import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient } from "@wellkin/client";
import { ErrorCode, newEntityId } from "@wellkin/core";
import {
  Button,
  Dialog,
  errorToastText,
  type FieldErrors,
  fieldErrorsFromFailure,
  fieldErrorsFromIssues,
  FormField,
  toast,
  useClock,
  useText,
} from "@wellkin/core/web";
import { LoaderCircle } from "lucide-react";
import { type FormEvent, useState } from "react";
import { z } from "zod";
import {
  checkReferenceUrl,
  REFERENCE_LABEL_MAX,
  REFERENCE_URL_MAX,
  ReferenceLinkRule,
  referenceLinkFields,
} from "../reference-links.ts";
import { useExerciseScope } from "./exercise-scope.tsx";
import {
  invalidateReferenceLinks,
  linkErrorMessages,
  type ReferenceLink,
} from "./reference-links-query.ts";
import { type TrainingText, useTrainingText } from "./training-text.ts";

interface Typed {
  url: string;
  label: string;
}

const typedLink = z.strictObject(referenceLinkFields);

/**
 * What is wrong with the typed link, checked as the capability will check it; `kept`, the address
 * a link being edited has now, may stay as it is.
 */
export function linkErrors(typed: Typed, kept?: string): FieldErrors {
  const parsed = typedLink.safeParse(typed);
  if (!parsed.success) return fieldErrorsFromIssues(parsed.error.issues, linkErrorMessages);
  const checked =
    parsed.data.url === undefined
      ? { rule: ReferenceLinkRule.Required }
      : checkReferenceUrl(parsed.data.url, kept);
  return "rule" in checked ? { url: linkErrorMessages.url?.[checked.rule] } : {};
}

export interface ReferenceLinkDialogProps {
  exercise: string;
  /** The link to edit, as last loaded; none to add one. */
  link?: ReferenceLink | undefined;
  onClose: () => void;
}

/**
 * Adds a link to an exercise changed here (the user's own, or a system one in the Training
 * catalogue), or edits one: its address and an optional label,
 * checked before sending. A retry of an add resends the same id, so the link is added once; a
 * link changed elsewhere offers Reload and keeps what the user typed.
 */
export function ReferenceLinkDialog({ exercise, link, onClose }: ReferenceLinkDialogProps) {
  const say = useTrainingText();
  const text = useText();
  const client = useClient();
  const queryClient = useQueryClient();
  const clock = useClock();
  const scope = useExerciseScope();
  const [id] = useState(() => newEntityId(clock));
  const initial: Typed = { url: link?.url ?? "", label: link?.label ?? "" };
  const [typed, setTyped] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const changed = typed.url !== initial.url || typed.label !== initial.label;

  const save = useMutation({
    mutationFn: (sent: Typed) =>
      link
        ? scope.editLink(client, { id: link.id, ...sent, expectedVersion: link.version })
        : scope.addLink(client, { id, exercise, ...sent }),
    onSuccess: async () => {
      toast.success(
        (link
          ? { key: "modules.training.references.saved" }
          : { key: "modules.training.references.added" }) satisfies TrainingText,
      );
      onClose();
      await invalidateReferenceLinks(queryClient);
    },
    onError: (error, sent) => {
      if (!(error instanceof FailedResult)) {
        toast.error(errorToastText(ErrorCode.Internal), {
          action: { kind: "retry", run: () => save.mutate(sent) },
        });
        return;
      }
      const fields = fieldErrorsFromFailure(error.failure, linkErrorMessages);
      if (Object.keys(fields).length > 0) {
        setErrors(fields);
      } else if (error.failure.code === ErrorCode.Conflict) {
        toast.error(errorToastText(ErrorCode.Conflict), {
          action: { kind: "reload", run: () => void invalidateReferenceLinks(queryClient) },
        });
      } else {
        toast.error(errorToastText(error.failure.code), {
          action: { kind: "retry", run: () => save.mutate(sent) },
        });
      }
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (save.isPending) return;
    const found = linkErrors(typed, link?.url);
    setErrors(found);
    if (Object.keys(found).length === 0) save.mutate(typed);
  };
  const change = (field: keyof Typed, value: string) => {
    setTyped((current) => ({ ...current, [field]: value }));
    setErrors(({ [field]: _fixed, exercise: _full, ...rest }) => rest);
  };

  return (
    <Dialog
      title={say({
        key: link
          ? "modules.training.references.editTitle"
          : "modules.training.references.addTitle",
      })}
      onClose={onClose}
      unsaved={changed && !save.isPending}
    >
      <form noValidate className="flex flex-col gap-6" onSubmit={submit}>
        <FormField
          label={{ key: "modules.training.references.url" } satisfies TrainingText}
          hint={{ key: "modules.training.references.urlHint" } satisfies TrainingText}
          error={errors.url}
          type="url"
          inputMode="url"
          autoComplete="off"
          maxLength={REFERENCE_URL_MAX}
          value={typed.url}
          onChange={(event) => change("url", event.target.value)}
        />
        <FormField
          label={{ key: "modules.training.references.label" } satisfies TrainingText}
          hint={{ key: "modules.training.references.labelHint" } satisfies TrainingText}
          error={errors.label}
          maxLength={REFERENCE_LABEL_MAX}
          value={typed.label}
          onChange={(event) => change("label", event.target.value)}
        />
        {errors.exercise && (
          <p role="alert" className="text-error">
            {text(errors.exercise)}
          </p>
        )}
        <div className="border-border flex flex-wrap justify-end gap-3 border-t pt-6">
          <Button variant="secondary" onClick={onClose}>
            {text({ key: "core.actions.cancel" })}
          </Button>
          <Button type="submit" aria-disabled={save.isPending}>
            {save.isPending && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
            {link
              ? text({ key: "core.actions.save" })
              : say({ key: "modules.training.references.submit" })}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
