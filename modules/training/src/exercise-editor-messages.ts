import { type EntryMetadata, Presentation } from "@wellkin/core";

// The copy for writing private exercises: the editor, Edit, Make a copy, and retiring and
// restoring. Part of the module's UI text (`messages.ts`).
export const exerciseEditorMessages = {
  "modules.training.new": "New exercise",
  "modules.training.new.submit": "Add exercise",
  "modules.training.new.saved": "Exercise added",
  "modules.training.edit": "Edit",
  "modules.training.edit.saved": "Exercise updated",
  "modules.training.edit.title": "Edit exercise",
  "modules.training.edit.back": "Back to exercise",
  "modules.training.detail.addDescription": "Add a description",
  "modules.training.detail.actions": "Actions for {name}",
  "modules.training.detail.retiredNote":
    "Retired: it isn't listed in your library. Restore it to bring it back.",
  "modules.training.retire": "Retire",
  "modules.training.restore": "Restore",
  "modules.training.retired": "Exercise retired",
  "modules.training.restored": "Exercise restored",
  "modules.training.catalogue.showRetired": "Show retired",
  "modules.training.copy": "Make a copy",
  "modules.training.copied": "Copy made. It's yours to change.",
  "modules.training.editor.name": "Name",
  "modules.training.editor.alternateNames": "Also called",
  "modules.training.editor.alternateNamesHint": "Other names you'd look for it by. One per line.",
  "modules.training.editor.description": "Description",
  "modules.training.editor.instructions": "How to do it",
  "modules.training.editor.instructionsHint": "One step per line, in order.",
  "modules.training.editor.activity": "Activity",
  "modules.training.editor.activityNone": "Not specified",
  "modules.training.editor.family": "Family",
  "modules.training.editor.familyNone": "None",
  "modules.training.editor.retiredOption": "{name} (retired)",
  "modules.training.editor.muscles": "Muscles worked",
  "modules.training.editor.musclesHint":
    "Primary muscles do most of the work; secondary ones help. Leave them all if you're not sure.",
  "modules.training.editor.muscle.none": "Not worked",
  "modules.training.editor.muscle.primary": "Primary",
  "modules.training.editor.muscle.secondary": "Secondary",
  "modules.training.editor.equipment": "Equipment",
  "modules.training.editor.equipment.unknown": "Not specified",
  "modules.training.editor.equipment.none": "No equipment",
  "modules.training.editor.equipment.needs": "Needs equipment",
  "modules.training.editor.equipment.needsHint":
    "Add each thing it needs. Where other equipment would do instead, add it to the same need.",
  "modules.training.editor.need": "Need {number}",
  "modules.training.editor.addEquipment": "Add equipment",
  "modules.training.editor.chooseEquipment": "Choose equipment",
  "modules.training.editor.removeEquipment": "Remove {name}",
  "modules.training.editor.removeNeed": "Remove need",
  "modules.training.editor.addNeed": "Add a need",
  "modules.training.editor.records": "Records",
  "modules.training.editor.recordsHint": "What you can record each time you do it.",
  "modules.training.editor.movement": "Movement",
  "modules.training.editor.loadBasis": "Load recorded",
  "modules.training.editor.distanceScale": "Distance shown in",
  "modules.training.distanceScale.short": "Meters or yards",
  "modules.training.distanceScale.long": "Kilometers or miles",
  "modules.training.editor.error.nameRequired": "Give the exercise a name.",
  "modules.training.editor.error.nameTooLong": "Use 100 characters or fewer.",
  "modules.training.editor.error.lineTooLong": "Keep each line to 100 characters or fewer.",
  "modules.training.editor.error.descriptionTooLong": "Use 2,000 characters or fewer.",
  "modules.training.editor.error.stepTooLong": "Keep each step to 500 characters or fewer.",
  "modules.training.editor.error.tooManyLines":
    "That's more than this can hold. Combine some lines.",
  "modules.training.editor.error.hiddenCharacters": "Remove tabs and hidden formatting characters.",
  "modules.training.editor.error.needsEmpty": "Choose the equipment it needs, or another option.",
  "modules.training.editor.error.activityRequired": "Choose the activity.",
  "modules.training.editor.error.equipmentRequired": "Choose No equipment or Needs equipment.",
  "modules.training.editor.error.retired":
    "This was retired since you chose it. Choose something else.",
} as const;

const validationMessage = { presentation: Presentation.ValidationMessage } as const;
const notification = { presentation: Presentation.Notification } as const;

/** Metadata for the entries above; spread into `trainingMetadata`. */
export const exerciseEditorMetadata: Readonly<
  Partial<Record<keyof typeof exerciseEditorMessages, EntryMetadata>>
> = {
  "modules.training.detail.actions": {
    presentation: Presentation.ScreenReaderText,
    parameters: { name: { description: "The exercise's name", sample: "Wall sit" } },
  },
  "modules.training.editor.retiredOption": {
    parameters: {
      name: { description: "A retired choice the exercise still names", sample: "Ab wheel" },
    },
  },
  "modules.training.editor.need": {
    parameters: { number: { description: "Which need this is, counting from 1", sample: "2" } },
  },
  "modules.training.editor.removeEquipment": {
    presentation: Presentation.ScreenReaderText,
    parameters: { name: { description: "The equipment item's name", sample: "Pull-up bar" } },
  },
  "modules.training.new.saved": notification,
  "modules.training.edit.saved": notification,
  "modules.training.retired": notification,
  "modules.training.restored": notification,
  "modules.training.copied": notification,
  "modules.training.editor.error.nameRequired": validationMessage,
  "modules.training.editor.error.nameTooLong": validationMessage,
  "modules.training.editor.error.lineTooLong": validationMessage,
  "modules.training.editor.error.descriptionTooLong": validationMessage,
  "modules.training.editor.error.stepTooLong": validationMessage,
  "modules.training.editor.error.tooManyLines": validationMessage,
  "modules.training.editor.error.hiddenCharacters": validationMessage,
  "modules.training.editor.error.needsEmpty": validationMessage,
  "modules.training.editor.error.activityRequired": validationMessage,
  "modules.training.editor.error.equipmentRequired": validationMessage,
  "modules.training.editor.error.retired": validationMessage,
};
