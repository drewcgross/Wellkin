import { useMutation, useQueryClient } from "@tanstack/react-query";
import { FailedResult, useClient, valueOf } from "@wellkin/client";
import { ErrorCode, plainDateIn } from "@wellkin/core";
import {
  ControlWidth,
  FieldGrid,
  type FieldErrors,
  fieldErrorsFromFailure,
  FieldRow,
  FormField,
  SaveBar,
  saveFailure,
  SettingsCard,
  SettingsSection,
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
import { type AccountText, PERSONAL_DETAILS_TITLE } from "./account-text.ts";
import {
  checkDraft,
  DRAFT_FIELDS,
  type Draft,
  draftOf,
  errorMessages,
  type PersonalDetailsChange,
  validDateOfBirth,
} from "./personal-details-draft.ts";

export interface PersonalDetailsFormProps {
  saved: PersonalDetails;
  /** The user's timezone, which says which day today is. */
  timeZone: string;
  /** Opens the form's card, above the fields: who the details belong to, a `SettingsBlock`. */
  header?: ReactNode;
}

/**
 * The user's names, pronouns and date of birth, saved together against the version shown, so a
 * stale save never overwrites newer details. The age follows the date of birth as it's typed. A new
 * version, saved here or loaded, starts a fresh draft from it, except after a conflict: the draft
 * stays over the newer version until the user chooses Discard and reload.
 */
export function PersonalDetailsForm({ saved, timeZone, header }: PersonalDetailsFormProps) {
  const text = useText();
  const say = (descriptor: AccountText) => text(descriptor);
  const client = useClient();
  const clock = useClock();
  const queryClient = useQueryClient();
  const id = useId();
  const [version, setVersion] = useState(saved.version);
  const [initial, setInitial] = useState(() => draftOf(saved));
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
          expectedVersion: version,
        }),
      ),
    onSuccess: async (updated) => {
      queryClient.setQueryData(personalDetailsQuery(client).queryKey, updated);
      await invalidateAccount(queryClient);
    },
    onError: (error) => {
      if (error instanceof FailedResult)
        setErrors(fieldErrorsFromFailure(error.failure, errorMessages));
    },
  });
  // A refusal the fields explain shows on them; any other failure shows in the save bar.
  const code = save.error instanceof FailedResult ? save.error.failure.code : ErrorCode.Internal;
  const failure =
    save.isError && Object.keys(errors).length === 0
      ? saveFailure(code, () => {
          save.reset();
          setDraft(initial);
          void invalidateAccount(queryClient);
        })
      : null;
  const conflicted = failure?.onReload !== undefined;
  if (saved.version !== version && !conflicted) {
    setVersion(saved.version);
    setInitial(draftOf(saved));
    setDraft(draftOf(saved));
    setErrors({});
  }

  const edit = (field: keyof Draft) => ({
    value: draft[field],
    error: errors[field],
    onChange: (event: { target: { value: string } }) =>
      setDraft((current) => ({ ...current, [field]: event.target.value })),
  });

  return (
    <form
      noValidate
      aria-label={say(PERSONAL_DETAILS_TITLE)}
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
          saved={
            save.isSuccess
              ? ({ key: "system.account.personalDetails.saved" } satisfies AccountText)
              : null
          }
          failure={failure}
          onDiscard={() => {
            setDraft(initial);
            setErrors({});
            save.reset();
          }}
        />
      </SettingsCard>
      <UnsavedChangesGuard dirty={dirty} page={PERSONAL_DETAILS_TITLE} />
    </form>
  );
}
