import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient, valueOf } from "@wellkin/client";
import { ErrorCode, plainDateIn } from "@wellkin/core";
import {
  ControlWidth,
  errorToastText,
  FieldGrid,
  type FieldErrors,
  fieldErrorsFromFailure,
  FieldRow,
  FormField,
  SaveBar,
  SettingsCard,
  SettingsSection,
  toast,
  UnsavedChangesGuard,
  useClock,
  useText,
} from "@wellkin/core/web";
import { type ReactNode, useId, useState } from "react";
import { ageOn } from "../date-of-birth.ts";
import {
  invalidateAccount,
  type PersonalDetails,
  personalDetailsQuery,
} from "./account-queries.ts";
import type { AccountText } from "./account-text.ts";
import {
  checkDraft,
  DRAFT_FIELDS,
  type Draft,
  draftOf,
  errorMessages,
  type PersonalDetailsChange,
  validDateOfBirth,
} from "./personal-details-draft.ts";

const TITLE = { key: "system.account.personalDetails.title" } satisfies AccountText;

export interface PersonalDetailsFormProps {
  saved: PersonalDetails;
  /** The user's timezone, which says which day today is. */
  timeZone: string;
  /** Opens the form's card, above the fields: who the details belong to, a `SettingsCardHeader`. */
  header?: ReactNode;
}

/**
 * The user's names, pronouns and date of birth, saved together against the version shown, so a
 * stale save never overwrites newer details. The age follows the date of birth as it's typed.
 */
export function PersonalDetailsForm({ saved, timeZone, header }: PersonalDetailsFormProps) {
  const text = useText();
  const say = (descriptor: AccountText) => text(descriptor);
  const client = useClient();
  const clock = useClock();
  const queryClient = useQueryClient();
  const id = useId();
  const [initial] = useState(() => draftOf(saved));
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const today = plainDateIn(clock.now(), timeZone);
  const dirty = DRAFT_FIELDS.some((field) => draft[field] !== initial[field]);
  const dateOfBirth = validDateOfBirth(draft, today);

  const save = useMutation({
    mutationFn: (change: PersonalDetailsChange) =>
      valueOf(
        client.invoke("system.account.updatePersonalDetails", {
          ...change,
          expectedVersion: saved.version,
        }),
      ),
    onSuccess: async (updated) => {
      toast.success({ key: "system.account.personalDetails.saved" } satisfies AccountText);
      queryClient.setQueryData(personalDetailsQuery(client).queryKey, updated);
      await invalidateAccount(queryClient);
    },
    onError: (error, change) => {
      const code = error instanceof FailedResult ? error.failure.code : ErrorCode.Internal;
      if (code === ErrorCode.Conflict) {
        toast.error(errorToastText(code), { onReload: () => void invalidateAccount(queryClient) });
        return;
      }
      const fieldErrors =
        error instanceof FailedResult ? fieldErrorsFromFailure(error.failure, errorMessages) : {};
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
      else toast.error(errorToastText(code), { onRetry: () => save.mutate(change) });
    },
  });

  const edit = (field: keyof Draft) => ({
    value: draft[field],
    error: errors[field],
    onChange: (event: { target: { value: string } }) =>
      setDraft((current) => ({ ...current, [field]: event.target.value })),
  });

  return (
    <form
      noValidate
      aria-label={say(TITLE)}
      onSubmit={(event) => {
        event.preventDefault();
        const checked = checkDraft(draft, today);
        if ("errors" in checked) {
          setErrors(checked.errors);
          return;
        }
        setErrors({});
        save.mutate(checked.change);
      }}
    >
      <SettingsCard>
        {header}
        <fieldset disabled={save.isPending}>
          <SettingsSection heading={{ key: "system.account.name.title" } satisfies AccountText}>
            <FieldGrid>
              <FormField
                label={{ key: "system.account.name.first" } satisfies AccountText}
                autoComplete="given-name"
                {...edit("firstName")}
              />
              <FormField
                label={{ key: "system.account.name.last" } satisfies AccountText}
                autoComplete="family-name"
                {...edit("lastName")}
              />
              <FormField
                label={{ key: "system.account.name.preferred" } satisfies AccountText}
                hint={{ key: "system.account.name.preferredHint" } satisfies AccountText}
                autoComplete="nickname"
                {...edit("preferredName")}
              />
              <FormField
                label={{ key: "system.account.pronouns" } satisfies AccountText}
                autoComplete="off"
                {...edit("pronouns")}
              />
            </FieldGrid>
          </SettingsSection>
          <SettingsSection heading={{ key: "system.account.age.title" } satisfies AccountText}>
            <FieldRow>
              <FormField
                type="date"
                label={{ key: "system.account.dateOfBirth" } satisfies AccountText}
                autoComplete="bday"
                max={today}
                width={ControlWidth.Short}
                {...edit("dateOfBirth")}
              />
              <div className="flex flex-col gap-1">
                <p id={`${id}-age-label`} className="font-semibold">
                  {say({ key: "system.account.age" })}
                </p>
                <output
                  aria-labelledby={`${id}-age-label`}
                  className={
                    dateOfBirth === null
                      ? "text-text-muted flex min-h-11 items-center"
                      : "text-text-strong flex min-h-11 items-center text-xl font-semibold"
                  }
                >
                  {dateOfBirth === null
                    ? say({ key: "system.account.age.none" })
                    : say({
                        key: "system.account.age.years",
                        values: { years: ageOn(dateOfBirth, today) },
                      })}
                </output>
              </div>
            </FieldRow>
          </SettingsSection>
        </fieldset>
        <SaveBar
          dirty={dirty}
          saving={save.isPending}
          onDiscard={() => {
            setDraft(initial);
            setErrors({});
          }}
        />
      </SettingsCard>
      <UnsavedChangesGuard dirty={dirty} page={TITLE} />
    </form>
  );
}
