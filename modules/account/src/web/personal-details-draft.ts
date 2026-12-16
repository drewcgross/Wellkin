import type { Capabilities } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import {
  type FieldErrors,
  fieldErrorsFromIssues,
  type FieldErrorMessages,
} from "@wellkin/core/web";
import type { AccountMessages } from "../../messages.ts";
import { DateOfBirthRule, dateOfBirthViolation } from "../date-of-birth.ts";
import { personalDetailsInput } from "../personal-details-input.ts";

type AccountText = DescriptorOf<AccountMessages>;
type PersonalDetails = Capabilities["system.account.getPersonalDetails"]["output"];
export type PersonalDetailsChange = Omit<
  Capabilities["system.account.updatePersonalDetails"]["input"],
  "expectedVersion"
>;

/** The form's fields, as typed: an absent detail is an empty field. */
export const DRAFT_FIELDS = [
  "firstName",
  "lastName",
  "preferredName",
  "pronouns",
  "dateOfBirth",
] as const;
export type Draft = Record<(typeof DRAFT_FIELDS)[number], string>;

export function draftOf(details: PersonalDetails): Draft {
  return {
    firstName: details.firstName ?? "",
    lastName: details.lastName ?? "",
    preferredName: details.preferredName ?? "",
    pronouns: details.pronouns ?? "",
    dateOfBirth: details.dateOfBirth ?? "",
  };
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** A date of birth the user may save on `today`, or null. */
export function validDateOfBirth(draft: Draft, today: string): string | null {
  const { dateOfBirth } = draft;
  return ISO_DATE.test(dateOfBirth) && dateOfBirthViolation(dateOfBirth, today) === null
    ? dateOfBirth
    : null;
}

const hiddenCharacters: AccountText = { key: "system.account.error.hiddenCharacters" };
const name = {
  too_big: { key: "system.account.error.nameTooLong" } satisfies AccountText,
  custom: hiddenCharacters,
};

/** What each field's broken rule says: by Zod issue code, or by the capability's rule. */
export const errorMessages: FieldErrorMessages = {
  firstName: name,
  lastName: name,
  preferredName: name,
  pronouns: {
    too_big: { key: "system.account.error.pronounsTooLong" } satisfies AccountText,
    custom: hiddenCharacters,
  },
  dateOfBirth: {
    [DateOfBirthRule.InFuture]: { key: "system.account.error.inFuture" } satisfies AccountText,
    [DateOfBirthRule.TooLongAgo]: { key: "system.account.error.tooLongAgo" } satisfies AccountText,
  },
};

/**
 * The change to send, checked by the capability's own rules first, so most mistakes show on their
 * field at once. Empty fields are sent as null: cleared.
 */
export function checkDraft(
  draft: Draft,
  today: string,
): { change: PersonalDetailsChange } | { errors: FieldErrors } {
  const parsed = personalDetailsInput.safeParse({
    ...draft,
    dateOfBirth: draft.dateOfBirth === "" ? null : draft.dateOfBirth,
  });
  const issues = parsed.success ? {} : fieldErrorsFromIssues(parsed.error.issues, errorMessages);
  // A well-formed date of birth is checked against today too, so every field says what's wrong.
  const rule = ISO_DATE.test(draft.dateOfBirth)
    ? dateOfBirthViolation(draft.dateOfBirth, today)
    : null;
  const ruleMessage = rule === null ? undefined : errorMessages.dateOfBirth?.[rule];
  const errors: FieldErrors = { ...issues, ...(ruleMessage && { dateOfBirth: ruleMessage }) };
  if (!parsed.success || Object.keys(errors).length > 0) return { errors };
  return {
    change: {
      firstName: parsed.data.firstName ?? null,
      lastName: parsed.data.lastName ?? null,
      preferredName: parsed.data.preferredName ?? null,
      pronouns: parsed.data.pronouns ?? null,
      dateOfBirth: parsed.data.dateOfBirth ?? null,
    },
  };
}
