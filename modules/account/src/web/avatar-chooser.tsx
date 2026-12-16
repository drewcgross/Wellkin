import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient, valueOf, type WellkinClient } from "@wellkin/client";
import { ErrorCode, type TextDescriptor } from "@wellkin/core";
import {
  Button,
  errorToastText,
  type FieldErrorMessages,
  fieldErrorsFromFailure,
  toast,
  useText,
} from "@wellkin/core/web";
import { type ComponentProps, useId, useRef, useState } from "react";
import { AvatarChoice, PictureRule } from "../account-terms.ts";
import { type Avatar, avatarQuery, invalidateAccount } from "./account-queries.ts";
import type { AccountText } from "./account-text.ts";
import { AvatarImage } from "./avatar.tsx";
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

/** One avatar command; each returns the avatar as it now is. */
type AvatarChange =
  | { id: "system.account.uploadPicture"; input: { image: string } }
  | { id: "system.account.chooseAvatar"; input: { choice: AvatarChoice } }
  | { id: "system.account.removePicture"; input: Record<string, never> };

const send = (client: WellkinClient, { id, input }: AvatarChange): Promise<Avatar> =>
  valueOf(client.invoke(id, input));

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
 * Where the user chooses their avatar: their initials or a picture they upload. Every change applies
 * at once, one command each: uploading selects the new picture, removing it returns to the
 * initials. A picked file is cropped and resized in the browser; a picture the server refuses says
 * why and leaves the previous one in place.
 */
export function AvatarChooser({ saved }: { saved: Avatar }) {
  const text = useText();
  const say = (descriptor: AccountText) => text(descriptor);
  const client = useClient();
  const queryClient = useQueryClient();
  const id = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<TextDescriptor | null>(null);

  const change = useMutation({
    mutationFn: (avatarChange: AvatarChange) => send(client, avatarChange),
    onMutate: () => setError(null),
    onSuccess: async (avatar) => {
      toast.success({ key: "system.account.avatar.saved" } satisfies AccountText);
      queryClient.setQueryData(avatarQuery(client).queryKey, avatar);
      await invalidateAccount(queryClient);
    },
    onError: (failure, avatarChange) => {
      const refused =
        failure instanceof FailedResult
          ? fieldErrorsFromFailure(failure.failure, serverMessages).image
          : undefined;
      if (refused) {
        setError(refused);
        return;
      }
      const code = failure instanceof FailedResult ? failure.failure.code : ErrorCode.Internal;
      toast.error(errorToastText(code), { onRetry: () => change.mutate(avatarChange) });
    },
  });

  async function upload(file: File | undefined) {
    if (!file) return;
    try {
      const image = await preparePicture(file);
      change.mutate({ id: "system.account.uploadPicture", input: { image } });
    } catch (failure) {
      if (!(failure instanceof PrepareError)) throw failure;
      setError(prepareMessages[failure.failure]);
    }
  }

  // While a choice is being saved, its radio stays checked rather than springing back.
  const pending = change.isPending ? change.variables : undefined;
  const chosen =
    pending?.id === "system.account.chooseAvatar" ? pending.input.choice : saved.choice;
  const option = (choice: AvatarChoice) => ({
    type: "radio" as const,
    name: `${id}-choice`,
    value: choice,
    checked: chosen === choice,
    onChange: () => change.mutate({ id: "system.account.chooseAvatar", input: { choice } }),
  });

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="border-border bg-surface flex flex-col gap-6 rounded-lg border p-6"
    >
      <div className="flex flex-col gap-1">
        <h3 id={`${id}-title`} className="text-xl">
          {say({ key: "system.account.avatar.title" })}
        </h3>
        <p className="text-text-muted">{say({ key: "system.account.avatar.note" })}</p>
      </div>
      <div className="flex justify-center">
        <AvatarImage avatar={saved} large />
      </div>
      <fieldset disabled={change.isPending} className="flex min-w-0 flex-col gap-3">
        <legend className="sr-only">{say({ key: "system.account.avatar.title" })}</legend>
        <Option
          id={`${id}-initials`}
          input={option(AvatarChoice.Initials)}
          label={{ key: "system.account.avatar.initials" }}
          hint={{ key: "system.account.avatar.initialsHint" }}
        />
        <Option
          id={`${id}-picture`}
          input={{ ...option(AvatarChoice.Picture), disabled: saved.picture === null }}
          label={{ key: "system.account.avatar.picture" }}
          hint={{ key: "system.account.avatar.pictureHint" }}
        />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Button variant="secondary" onClick={() => fileInput.current?.click()}>
            {say({
              key:
                saved.picture === null
                  ? "system.account.avatar.upload"
                  : "system.account.avatar.replace",
            })}
          </Button>
          {saved.picture !== null && (
            <Button
              variant="link"
              onClick={() => change.mutate({ id: "system.account.removePicture", input: {} })}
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
              // Cleared, so picking the same file again still uploads it.
              event.target.value = "";
            }}
          />
        </div>
        <p role="alert" className="text-error empty:hidden">
          {error && text(error)}
        </p>
      </fieldset>
    </section>
  );
}
