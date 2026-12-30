import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient, valueOf } from "@wellkin/client";
import { ErrorCode, type TextDescriptor } from "@wellkin/core";
import {
  Button,
  Dialog,
  errorToastText,
  type FieldErrorMessages,
  fieldErrorsFromFailure,
  toast,
  useText,
} from "@wellkin/core/web";
import {
  type ComponentProps,
  type Dispatch,
  type SetStateAction,
  useId,
  useRef,
  useState,
} from "react";
import { AvatarChoice, PictureRule } from "../account-terms.ts";
import { type Avatar, avatarQuery, invalidateAccount } from "./account-queries.ts";
import type { AccountText } from "./account-text.ts";
import { AvatarImage } from "./avatar.tsx";
import {
  type AvatarChange,
  type AvatarDraft,
  changeFrom,
  choose,
  draftOf,
  pick,
  remove,
} from "./avatar-draft.ts";
import { PrepareError, PrepareFailure, preparePicture } from "./prepare-picture.ts";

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

export interface AvatarDialogProps {
  /** Cancel, Close, Esc, or a save that went through; the owner stops rendering the dialog. */
  onClose: () => void;
}

/**
 * Where the user changes their avatar: their initials or a picture they upload, previewed until they
 * save. It reads the avatar itself, so anything that opens it (the Personal details tab, later the
 * user menu or onboarding) only says when it closes. Nothing is sent until Save, and Save sends one
 * command. Cancel drops the changes; Close, Esc and Back ask first.
 */
export function AvatarDialog({ onClose }: AvatarDialogProps) {
  const text = useText();
  const avatar = useQuery(avatarQuery(useClient()));
  // Held here, not in the form, so the dialog knows whether closing would lose a change.
  const [draft, setDraft] = useState<AvatarDraft | null>(null);
  const unsaved =
    avatar.data !== undefined && draft !== null && changeFrom(avatar.data, draft) !== null;
  return (
    <Dialog
      title={text({ key: "system.account.avatar.change" } satisfies AccountText)}
      onClose={onClose}
      unsaved={unsaved}
    >
      {avatar.data && (
        <AvatarForm
          saved={avatar.data}
          draft={draft ?? draftOf(avatar.data)}
          setDraft={setDraft}
          onClose={onClose}
        />
      )}
    </Dialog>
  );
}

/**
 * The choice over the saved avatar. A picked file is cropped and resized in the browser; a picture
 * the server refuses says why and leaves the saved one in place.
 */
interface AvatarFormProps {
  saved: Avatar;
  /** The avatar as chosen so far: the saved one until the user changes it. */
  draft: AvatarDraft;
  setDraft: Dispatch<SetStateAction<AvatarDraft | null>>;
  onClose: () => void;
}

function AvatarForm({ saved, draft, setDraft, onClose }: AvatarFormProps) {
  const text = useText();
  const say = (descriptor: AccountText) => text(descriptor);
  const client = useClient();
  const queryClient = useQueryClient();
  const id = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const uploadButton = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState<TextDescriptor | null>(null);
  const change = changeFrom(saved, draft);

  const save = useMutation({
    mutationFn: ({ id: command, input }: AvatarChange) => valueOf(client.invoke(command, input)),
    onMutate: () => setError(null),
    onSuccess: async (avatar) => {
      toast.success({ key: "system.account.avatar.saved" } satisfies AccountText);
      queryClient.setQueryData(avatarQuery(client).queryKey, avatar);
      onClose();
      await invalidateAccount(queryClient);
    },
    onError: (failure, sent) => {
      const refused =
        failure instanceof FailedResult
          ? fieldErrorsFromFailure(failure.failure, serverMessages).image
          : undefined;
      if (refused) {
        setDraft(null);
        setError(refused);
        return;
      }
      const code = failure instanceof FailedResult ? failure.failure.code : ErrorCode.Internal;
      toast.error(errorToastText(code), {
        action: { kind: "retry", run: () => save.mutate(sent) },
      });
    },
  });

  async function upload(file: File | undefined) {
    if (!file) return;
    try {
      setDraft(pick(await preparePicture(file)));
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
    onChange: () => setDraft(choose(saved, draft, choice)),
  });

  return (
    <form
      noValidate
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        if (change) save.mutate(change);
      }}
    >
      <div className="flex justify-center">
        <AvatarImage
          avatar={{
            choice: draft.choice,
            initials: saved.initials,
            picture: draft.picture?.url ?? null,
          }}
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
          <Button ref={uploadButton} variant="secondary" onClick={() => fileInput.current?.click()}>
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
                setDraft(remove());
                setError(null);
                // Remove is gone once there is no picture; focus stays in the dialog.
                uploadButton.current?.focus();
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
              void upload(event.target.files?.[0]);
              // Cleared, so picking the same file again still counts.
              event.target.value = "";
            }}
          />
        </div>
        <p role="alert" className="text-error empty:hidden">
          {error && text(error)}
        </p>
      </fieldset>
      <div className="border-border flex flex-wrap justify-end gap-3 border-t pt-6">
        <Button variant="secondary" onClick={onClose}>
          {text({ key: "core.actions.cancel" })}
        </Button>
        <Button type="submit" disabled={change === null || save.isPending}>
          {say({ key: "system.account.avatar.save" })}
        </Button>
      </div>
    </form>
  );
}
