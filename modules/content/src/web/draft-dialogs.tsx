import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useClient, valueOf } from "@wellkin/client";
import { newEntityId } from "@wellkin/core";
import {
  Button,
  Dialog,
  errorToastText,
  FormField,
  toast,
  useClock,
  useText,
} from "@wellkin/core/web";
import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import { DESCRIPTION_MAX } from "../version-terms.ts";
import { failureCode, invalidateContent, type Version } from "./versions-query.ts";
import { type ContentText, useContentText } from "./content-text.ts";

interface DescriptionDialogProps {
  /** The dialog's heading, already rendered. */
  title: string;
  /** A line saying what the dialog does, above the field. */
  intro?: string | undefined;
  initial: string;
  submitLabel: ContentText;
  /** Whether submitting needs a change: none when saving would change nothing. */
  needsChange: boolean;
  pending: boolean;
  onSubmit: (description: string | null) => void;
  onClose: () => void;
}

/**
 * A dialog with a draft's optional description, checked for length before it is sent; blank
 * means none. Closing it with a changed description asks first; Cancel discards at once.
 */
function DescriptionDialog({
  title,
  intro,
  initial,
  submitLabel,
  needsChange,
  pending,
  onSubmit,
  onClose,
}: DescriptionDialogProps) {
  const text = useText();
  const say = useContentText();
  const [description, setDescription] = useState(initial);
  const trimmed = description.trim();
  const tooLong = trimmed.length > DESCRIPTION_MAX;
  const changed = description !== initial;
  return (
    <Dialog title={title} onClose={onClose} unsaved={changed && !pending}>
      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={(event) => {
          event.preventDefault();
          if (!tooLong) onSubmit(trimmed === "" ? null : trimmed);
        }}
      >
        {intro && <p className="text-text-muted">{intro}</p>}
        <FormField
          label={{ key: "system.content.draft.descriptionLabel" } satisfies ContentText}
          hint={{ key: "system.content.draft.descriptionHint" } satisfies ContentText}
          error={
            tooLong
              ? ({
                  key: "system.content.draft.descriptionTooLong",
                  values: { max: String(DESCRIPTION_MAX) },
                } satisfies ContentText)
              : undefined
          }
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
        <div className="border-border flex flex-wrap justify-end gap-3 border-t pt-6">
          <Button variant="secondary" onClick={onClose}>
            {text({ key: "core.actions.cancel" })}
          </Button>
          <Button type="submit" disabled={pending || (needsChange && !changed)}>
            {pending && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
            {say(submitLabel)}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

export interface NewDraftDialogProps {
  owner: string;
  /** The owner's display name, already rendered. */
  ownerName: string;
  onClose: () => void;
  /** The draft was created; called before `onClose`. */
  onCreated?: ((created: Version) => void) | undefined;
}

/** Creates a draft of `owner` once its form is submitted: never implicitly, and once per sheet. */
export function NewDraftDialog({ owner, ownerName, onClose, onCreated }: NewDraftDialogProps) {
  const say = useContentText();
  const client = useClient();
  const queryClient = useQueryClient();
  // One id per sheet, so a retry of the same create is replayed, never a second draft.
  const clock = useClock();
  const [id] = useState(() => newEntityId(clock));
  const create = useMutation({
    mutationFn: (description: string | null) =>
      valueOf(client.invoke("system.content.createDraft", { id, owner, description })),
    onSuccess: async (created) => {
      toast.success({
        key: "system.content.newDraft.created",
        values: { number: String(created.number) },
      } satisfies ContentText);
      onCreated?.(created);
      onClose();
      await invalidateContent(queryClient);
    },
    onError: (error, description) =>
      toast.error(errorToastText(failureCode(error)), {
        action: { kind: "retry", run: () => create.mutate(description) },
      }),
  });
  return (
    <DescriptionDialog
      title={say({ key: "system.content.newDraft.title", values: { owner: ownerName } })}
      intro={say({ key: "system.content.newDraft.description" })}
      initial=""
      submitLabel={{ key: "system.content.newDraft.create" }}
      needsChange={false}
      pending={create.isPending}
      onSubmit={(description) => create.mutate(description)}
      onClose={onClose}
    />
  );
}

export interface DescribeDraftDialogProps {
  draft: Pick<Version, "id" | "number" | "description">;
  onClose: () => void;
}

/** Changes a draft's description; the last change wins. */
export function DescribeDraftDialog({ draft, onClose }: DescribeDraftDialogProps) {
  const say = useContentText();
  const client = useClient();
  const queryClient = useQueryClient();
  const number = String(draft.number);
  const describe = useMutation({
    mutationFn: (description: string | null) =>
      valueOf(client.invoke("system.content.describeDraft", { id: draft.id, description })),
    onSuccess: async () => {
      toast.success({
        key: "system.content.describe.saved",
        values: { number },
      } satisfies ContentText);
      onClose();
      await invalidateContent(queryClient);
    },
    onError: (error, description) =>
      toast.error(errorToastText(failureCode(error)), {
        action: { kind: "retry", run: () => describe.mutate(description) },
      }),
  });
  return (
    <DescriptionDialog
      title={say({ key: "system.content.describe.title", values: { number } })}
      initial={draft.description ?? ""}
      submitLabel={{ key: "system.content.describe.save" }}
      needsChange
      pending={describe.isPending}
      onSubmit={(description) => describe.mutate(description)}
      onClose={onClose}
    />
  );
}
