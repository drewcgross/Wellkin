import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useClient, valueOf } from "@wellkin/client";
import { type DescriptorOf, newEntityId } from "@wellkin/core";
import {
  Button,
  errorToastText,
  FormField,
  Sheet,
  toast,
  useClock,
  useText,
} from "@wellkin/core/web";
import { LoaderCircle } from "lucide-react";
import { useState } from "react";
import type { ContentMessages } from "../../messages.ts";
import { DESCRIPTION_MAX } from "../version-terms.ts";
import { failureCode, invalidateContent, type Version } from "./versions-query.ts";

type ContentText = DescriptorOf<ContentMessages>;

interface DescriptionFormProps {
  initial: string;
  submitLabel: ContentText;
  pending: boolean;
  onSubmit: (description: string | null) => void;
}

/** A draft's optional description, checked for length before it is sent; blank means none. */
function DescriptionForm({ initial, submitLabel, pending, onSubmit }: DescriptionFormProps) {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
  const [description, setDescription] = useState(initial);
  const trimmed = description.trim();
  const tooLong = trimmed.length > DESCRIPTION_MAX;
  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (!tooLong) onSubmit(trimmed === "" ? null : trimmed);
      }}
    >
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
      <Button type="submit" className="self-start" disabled={pending}>
        {pending && <LoaderCircle aria-hidden className="size-5 animate-spin" />}
        {say(submitLabel)}
      </Button>
    </form>
  );
}

export interface NewDraftSheetProps {
  owner: string;
  /** The owner's display name, already rendered. */
  ownerName: string;
  onClose: () => void;
  /** The draft was created; called before `onClose`. */
  onCreated?: ((created: Version) => void) | undefined;
}

/** Creates a draft of `owner` once its form is submitted: never implicitly, and once per sheet. */
export function NewDraftSheet({ owner, ownerName, onClose, onCreated }: NewDraftSheetProps) {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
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
        onRetry: () => create.mutate(description),
      }),
  });
  return (
    <Sheet
      title={say({ key: "system.content.newDraft.title", values: { owner: ownerName } })}
      description={say({ key: "system.content.newDraft.description" })}
      onClose={onClose}
    >
      <DescriptionForm
        initial=""
        submitLabel={{ key: "system.content.newDraft.create" }}
        pending={create.isPending}
        onSubmit={(description) => create.mutate(description)}
      />
    </Sheet>
  );
}

export interface DescribeDraftSheetProps {
  draft: Pick<Version, "id" | "number" | "description">;
  onClose: () => void;
}

/** Changes a draft's description; the last change wins. */
export function DescribeDraftSheet({ draft, onClose }: DescribeDraftSheetProps) {
  const text = useText();
  const say = (descriptor: ContentText) => text(descriptor);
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
        onRetry: () => describe.mutate(description),
      }),
  });
  return (
    <Sheet
      title={say({ key: "system.content.describe.title", values: { number } })}
      onClose={onClose}
    >
      <DescriptionForm
        initial={draft.description ?? ""}
        submitLabel={{ key: "system.content.describe.save" }}
        pending={describe.isPending}
        onSubmit={(description) => describe.mutate(description)}
      />
    </Sheet>
  );
}
