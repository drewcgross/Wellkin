import { type ContentMetadata, Presentation } from "@wellkin/core";
import type { AccountMessages } from "../messages.ts";

const notification = { presentation: Presentation.Notification } as const;
const validationMessage = { presentation: Presentation.ValidationMessage } as const;

/** Metadata for the account module's content entries; entries not listed are page text. */
export const accountMetadata: ContentMetadata<keyof AccountMessages> = {
  entries: {
    "system.account.personalDetails.saved": notification,
    "system.account.age.years": {
      parameters: { years: { description: "The user's age in whole years", sample: 23 } },
    },
    "system.account.error.nameTooLong": validationMessage,
    "system.account.error.pronounsTooLong": validationMessage,
    "system.account.error.hiddenCharacters": validationMessage,
    "system.account.error.inFuture": validationMessage,
    "system.account.error.tooLongAgo": validationMessage,
    "system.account.avatar.saved": notification,
    "system.account.avatar.error.unreadable": validationMessage,
    "system.account.avatar.error.noWebp": validationMessage,
    "system.account.avatar.error.notWebp": validationMessage,
    "system.account.avatar.error.tooLarge": validationMessage,
  },
};
