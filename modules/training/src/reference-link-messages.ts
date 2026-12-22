import { type EntryMetadata, Presentation } from "@wellkin/core";

// The copy for reference links: the References section of an exercise's page and the dialog that
// adds or edits a link. Part of the module's UI text (`messages.ts`).
export const referenceLinkMessages = {
  "modules.training.references.title": "References",
  "modules.training.references.addActions": "Add to references",
  "modules.training.references.add": "Add a video link",
  "modules.training.references.full": "An exercise can have up to 10 links.",
  "modules.training.references.loadFailed": "References couldn't be loaded.",
  "modules.training.references.newTab": "(opens in a new tab)",
  "modules.training.references.play": "Play here",
  "modules.training.references.close": "Close video",
  "modules.training.references.player": "{name} video",
  "modules.training.references.notAllowed": "Wellkin no longer opens links to this site.",
  "modules.training.references.actions": "Actions for {name}",
  "modules.training.references.edit": "Edit",
  "modules.training.references.remove": "Remove",
  "modules.training.references.removeTitle": "Remove this link?",
  "modules.training.references.removeDescription":
    "{name} comes off this exercise. To get it back, add its address again.",
  "modules.training.references.removeConfirm": "Remove link",
  "modules.training.references.added": "Link added",
  "modules.training.references.saved": "Link saved",
  "modules.training.references.removed": "Link removed",
  "modules.training.references.addTitle": "Add a video link",
  "modules.training.references.editTitle": "Edit link",
  "modules.training.references.url": "Address",
  "modules.training.references.urlHint":
    "The address of one YouTube or Vimeo video, starting with https://, not a channel or playlist.",
  "modules.training.references.label": "Label (optional)",
  "modules.training.references.labelHint": "Shown in place of the address.",
  "modules.training.references.submit": "Add link",
  "modules.training.references.error.required": "Enter the link's address.",
  "modules.training.references.error.invalid": "Enter the whole address, starting with https://",
  "modules.training.references.error.notHttps": "Use an address starting with https://",
  "modules.training.references.error.notAllowed": "Wellkin opens links to YouTube and Vimeo only.",
  "modules.training.references.error.liveStream":
    "Link to a video, not a live stream: a stream's link stops working once it ends.",
  "modules.training.references.error.notVideo":
    "Link to one video, not a channel, playlist or other page.",
  "modules.training.references.error.urlTooLong": "Use 2,000 characters or fewer.",
  "modules.training.references.error.labelTooLong": "Use 100 characters or fewer.",
  "modules.training.references.error.hiddenCharacters": "Remove hidden formatting characters.",
  "modules.training.references.error.tooMany":
    "This exercise already has 10 links. Remove one to add another.",
} as const;

const validationMessage = { presentation: Presentation.ValidationMessage } as const;
const notification = { presentation: Presentation.Notification } as const;
const linkName = {
  description: "The link's label, or its address when it has none",
  sample: "Form check",
};

/** Metadata for the entries above; spread into `trainingMetadata`. */
export const referenceLinkMetadata: Readonly<
  Partial<Record<keyof typeof referenceLinkMessages, EntryMetadata>>
> = {
  "modules.training.references.addActions": { presentation: Presentation.ScreenReaderText },
  "modules.training.references.newTab": { presentation: Presentation.ScreenReaderText },
  "modules.training.references.player": {
    presentation: Presentation.ScreenReaderText,
    parameters: { name: linkName },
  },
  "modules.training.references.actions": {
    presentation: Presentation.ScreenReaderText,
    parameters: { name: linkName },
  },
  "modules.training.references.removeDescription": { parameters: { name: linkName } },
  "modules.training.references.added": notification,
  "modules.training.references.saved": notification,
  "modules.training.references.removed": notification,
  "modules.training.references.error.required": validationMessage,
  "modules.training.references.error.invalid": validationMessage,
  "modules.training.references.error.notHttps": validationMessage,
  "modules.training.references.error.notAllowed": validationMessage,
  "modules.training.references.error.liveStream": validationMessage,
  "modules.training.references.error.notVideo": validationMessage,
  "modules.training.references.error.urlTooLong": validationMessage,
  "modules.training.references.error.labelTooLong": validationMessage,
  "modules.training.references.error.hiddenCharacters": validationMessage,
  "modules.training.references.error.tooMany": validationMessage,
};
