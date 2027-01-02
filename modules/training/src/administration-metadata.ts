import type { ContentMetadata } from "@wellkin/core";
import type { administrationMessages } from "./administration-messages.ts";

const name = (description: string) => ({
  parameters: { name: { description, sample: "Kettlebell" } },
});

const routineName = {
  parameters: { name: { description: "The system routine's name", sample: "Upper body two" } },
};

/** Metadata for the Training catalogue's content entries; spread into `trainingMetadata`. */
export const administrationMetadata: ContentMetadata<
  keyof typeof administrationMessages
>["entries"] = {
  "modules.training.administration.item.actions": name("The vocabulary item's name"),
  "modules.training.administration.renameTitle": name("The vocabulary item's name before renaming"),
  "modules.training.administration.retireTitle": name("The name of the vocabulary item to retire"),
  "modules.training.administration.exercises.retireTitle": {
    parameters: { name: { description: "The system exercise's name", sample: "Push-up" } },
  },
  "modules.training.administration.routines.retireTitle": routineName,
  "modules.training.administration.routines.hideDescription": routineName,
  "modules.training.administration.added": name("The new vocabulary item's name"),
  "modules.training.administration.renamed": name("The vocabulary item's new name"),
  "modules.training.administration.retiredToast": name("The retired vocabulary item's name"),
  "modules.training.administration.restored": name("The restored vocabulary item's name"),
  "modules.training.administration.name.tooLong": {
    parameters: { max: { description: "The longest name allowed, in characters", sample: "60" } },
  },
};
