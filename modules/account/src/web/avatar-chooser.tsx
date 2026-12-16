import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient, valueOf, type WellkinClient } from "@wellkin/client";
import { type DescriptorOf, ErrorCode, type TextDescriptor } from "@wellkin/core";
import {
  Button,
  errorToastText,
  type FieldErrorMessages,
  fieldErrorsFromFailure,
  toast,
  useText,
} from "@wellkin/core/web";
import { type ComponentProps, useId, useRef, useState } from "react";
import type { AccountMessages } from "../../messages.ts";
import { AvatarChoice, PictureRule } from "../account-terms.ts";
import { invalidateAccount } from "./account-queries.ts";
import { type Avatar, type AvatarDraft, changesFrom, draftOf } from "./avatar-draft.ts";
import { AvatarImage } from "./avatar.tsx";
import { avatarQuery } from "./avatar-queries.ts";
import { PrepareError, PrepareFailure, preparePicture } from "./prepare-picture.ts";

type AccountText = DescriptorOf<AccountMessages>;

const prepareMessages: Record<PrepareFailure, AccountText> = {
  [PrepareFailure.Unreadable]: { key: "system.account.avatar.error.unreadable" },
  [PrepareFailure.NoWebp]: { key: "system.account.avatar.error.noWebp" },
};

const serverMessages: FieldErrorMessages = {
  image: {
    [PictureRule.NotWebp]: { key: "system.account.avatar.error.notWebp" } satisfies AccountText,
    [PictureRule.TooLarge]: { key: "system.account.avatar.error.tooLarge" } satisfies AccountText,
  },
};

/** Sends the draft's commands in order; the last one's avatar is the saved one. */
async function send(client: WellkinClient, saved: Avatar, draft: AvatarDraft): Promise<Avatar> {
  let avatar = saved;
  for (const change of changesFrom(saved, draft)) {
    avatar = await valueOf(client.invoke(change.id, change.input));
  }
  return avatar;
}

interface OptionProps {
  id: string;
  input: ComponentProps<"input">;
  label: AccountText;
  hint: AccountText;
}

/**
 * One choice as a radio card. The radio is named by its label alone and described by its hint, so
 * the hint's words never match a search for another field's name.
 */
function Option({ id, input, label, hint }: OptionProps) {
  const text = useText();
  return (
    // The hint darkens on the chosen option: muted text is too faint on Soft Mint.
    <label className="group border-border-strong has-checked:border-primary has-checked:bg-accent-surface has-checked:ring-primary flex cursor-pointer items-start gap-3 rounded-lg border p-4 has-checked:ring-1 has-disabled:cursor-not-allowed has-disabled:opacity-60">
      <input
        {...input}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-hint`}
        className="accent-primary mt-1 size-4 shrink-0"
      />
      <span>
        <span id={`${id}-label`} className="block font-semibold">
          {text(label)}
        </span>
        <span id={`${id}-hint`} className="text-text-muted group-has-checked:text-text block">
          {text(hint)}
        </span>
      </span>
    </label>
  );
}

/**
 * Where the user chooses their avatar: their initials or a picture they upload, previewed before
 * they save. A picked file is cropped and resized in the browser; a picture the server refuses says
 * why and leaves the saved one in place.
 */
export function AvatarChooser({ saved }: { saved: Avatar }) {
  const text = useText();
  const say = (descriptor: AccountText) => text(descriptor);
  const client = useClient();
  const queryClient = useQueryClient();
  const id = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(() => draftOf(saved));
  const [error, setError] = useState<TextDescriptor | null>(null);
  const dirty = changesFrom(saved, draft).length > 0;

  const save = useMutation({
    mutationFn: (change: AvatarDraft) => send(client, saved, change),
    onSuccess: async (avatar) => {
      toast.success({ key: "system.account.avatar.saved" } satisfies AccountText);
      queryClient.setQueryData(avatarQuery(client).queryKey, avatar);
      setDraft(draftOf(avatar));
      await invalidateAccount(queryClient);
    },
    onError: (failure, change) => {
      const refused =
        failure instanceof FailedResult
          ? fieldErrorsFromFailure(failure.failure, serverMessages).image
          : undefined;
      if (refused) {
        setDraft(draftOf(saved));
        setError(refused);
        return;
      }
      const code = failure instanceof FailedResult ? failure.failure.code : ErrorCode.Internal;
      toast.error(errorToastText(code), { onRetry: () => save.mutate(change) });
    },
  });

  async function pick(file: File | undefined) {
    if (!file) return;
    try {
      const picture = await preparePicture(file);
      setDraft({ choice: AvatarChoice.Picture, picture });
      setError(null);
    } catch (failure) {
      if (!(failure instanceof PrepareError)) throw failure;
      setError(prepareMessages[failure.failure]);
    }
  }

  const option = (choice: AvatarChoice) => ({
    type: "radio" as const,
    name: `${id}-choice`,
    value: choice,
    checked: draft.choice === choice,
    onChange: () => setDraft((current) => ({ ...current, choice })),
  });

  return (
    <form
      noValidate
      aria-labelledby={`${id}-title`}
      className="border-border bg-surface flex flex-col gap-6 rounded-lg border p-6"
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        save.mutate(draft);
      }}
    >
      <div className="flex flex-col gap-1">
        <h3 id={`${id}-title`} className="text-xl">
          {say({ key: "system.account.avatar.title" })}
        </h3>
        <p className="text-text-muted">{say({ key: "system.account.avatar.note" })}</p>
      </div>
      <div className="flex justify-center">
        <AvatarImage
          avatar={{ ...draft, initials: saved.initials, picture: draft.picture?.url ?? null }}
          large
        />
      </div>
      <fieldset disabled={save.isPending} className="flex min-w-0 flex-col gap-3">
        <legend className="sr-only">{say({ key: "system.account.avatar.title" })}</legend>
        <Option
          id={`${id}-initials`}
          input={option(AvatarChoice.Initials)}
          label={{ key: "system.account.avatar.initials" }}
          hint={{ key: "system.account.avatar.initialsHint" }}
        />
        <Option
          id={`${id}-picture`}
          input={{ ...option(AvatarChoice.Picture), disabled: draft.picture === null }}
          label={{ key: "system.account.avatar.picture" }}
          hint={{ key: "system.account.avatar.pictureHint" }}
        />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Button variant="secondary" onClick={() => fileInput.current?.click()}>
            {say({
              key:
                draft.picture === null
                  ? "system.account.avatar.upload"
                  : "system.account.avatar.replace",
            })}
          </Button>
          {draft.picture !== null && (
            <Button
              variant="link"
              onClick={() => {
                setDraft({ choice: AvatarChoice.Initials, picture: null });
                setError(null);
              }}
            >
              {say({ key: "system.account.avatar.remove" })}
            </Button>
          )}
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              void pick(event.target.files?.[0]);
              // Cleared, so picking the same file again still counts as a change.
              event.target.value = "";
            }}
          />
        </div>
        <p role="alert" className="text-error empty:hidden">
          {error && text(error)}
        </p>
      </fieldset>
      <div className="flex flex-wrap justify-end gap-3">
        <Button
          variant="secondary"
          disabled={!dirty || save.isPending}
          onClick={() => {
            setDraft(draftOf(saved));
            setError(null);
          }}
        >
          {text({ key: "core.actions.cancel" })}
        </Button>
        <Button type="submit" disabled={!dirty || save.isPending}>
          {say({ key: "system.account.avatar.save" })}
        </Button>
      </div>
    </form>
  );
}
