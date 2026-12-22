import { DialogPart, type EntryMetadata, Presentation } from "@wellkin/core";

// The text for reference images in an exercise's References: adding (in a dialog that gives the
// limits first), viewing and removing them.
// Spread into `trainingMessages` and `trainingMetadata`.
export const referenceImageMessages = {
  "modules.training.images.add": "Add an image",
  "modules.training.images.addTitle": "Add an image",
  "modules.training.images.choose": "Choose an image",
  "modules.training.images.limits": "Up to {max} images: JPEG, PNG or WebP, {size} MB each.",
  "modules.training.images.full":
    "This exercise has {max} images, as many as it can hold. Remove one to add another.",
  "modules.training.images.open": "Image {number} of {count}",
  "modules.training.images.viewTitle": "{name}: image {number} of {count}",
  "modules.training.images.loadFailed": "This image couldn't be loaded.",
  "modules.training.images.remove": "Remove image {number}",
  "modules.training.images.removeTitle": "Remove image {number}?",
  "modules.training.images.removeDescription":
    "It's deleted for good. Copies you made of this exercise keep theirs.",
  "modules.training.images.removeAction": "Remove image",
  "modules.training.images.added": "Image added",
  "modules.training.images.removed": "Image removed",
  "modules.training.images.error.wrongType": "Choose a JPEG, PNG or WebP image.",
  "modules.training.images.error.tooBig": "That file is over {size} MB. Choose a smaller one.",
  "modules.training.images.error.unreadable":
    "That image couldn't be read. Choose a JPEG, PNG or WebP image.",
  "modules.training.images.error.tooLarge": "That image is too large. Choose a smaller one.",
} as const;

const number = { description: "Which image, counting from 1 in the order added", sample: "2" };
const count = { description: "How many images the exercise has", sample: "3" };
const max = { description: "The most images an exercise holds", sample: "5" };
const size = { description: "The largest file the user may choose, in MB", sample: "10" };
const removeDialog = (part: DialogPart) =>
  ({ presentation: Presentation.Dialog, dialog: { group: "removeImage", part } }) as const;
const addDialog = (part: DialogPart) =>
  ({ presentation: Presentation.Dialog, dialog: { group: "addImage", part } }) as const;
const validationMessage = { presentation: Presentation.ValidationMessage } as const;

/** Metadata for the entries above. */
export const referenceImageMetadata: Readonly<
  Partial<Record<keyof typeof referenceImageMessages, EntryMetadata>>
> = {
  "modules.training.images.addTitle": addDialog(DialogPart.Title),
  "modules.training.images.limits": {
    ...addDialog(DialogPart.Description),
    parameters: { max, size },
  },
  "modules.training.images.choose": addDialog(DialogPart.Action),
  "modules.training.images.full": { parameters: { max } },
  "modules.training.images.open": {
    presentation: Presentation.ScreenReaderText,
    parameters: { number, count },
  },
  "modules.training.images.viewTitle": {
    parameters: {
      name: { description: "The exercise's name", sample: "Push-up" },
      number,
      count,
    },
  },
  "modules.training.images.remove": {
    presentation: Presentation.ScreenReaderText,
    parameters: { number },
  },
  "modules.training.images.removeTitle": {
    ...removeDialog(DialogPart.Title),
    parameters: { number },
  },
  "modules.training.images.removeDescription": removeDialog(DialogPart.Description),
  "modules.training.images.removeAction": removeDialog(DialogPart.Action),
  "modules.training.images.added": { presentation: Presentation.Notification },
  "modules.training.images.removed": { presentation: Presentation.Notification },
  "modules.training.images.error.wrongType": validationMessage,
  "modules.training.images.error.tooBig": { ...validationMessage, parameters: { size } },
  "modules.training.images.error.unreadable": validationMessage,
  "modules.training.images.error.tooLarge": validationMessage,
};
