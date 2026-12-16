import { type ContentMetadata, Presentation } from "@wellkin/core";
import type { GoalsMessages } from "../messages.ts";

// Metadata for Goals' content entries, beside `goalsMessages`. Entries not listed are page text
// with no parameters.

const notification = { presentation: Presentation.Notification } as const;
const validationMessage = { presentation: Presentation.ValidationMessage } as const;
const screenReaderText = { presentation: Presentation.ScreenReaderText } as const;

const closeDialog = (part: "title" | "description" | "action") =>
  ({ presentation: Presentation.Dialog, dialog: { group: "close-goal", part } }) as const;

const runtime = (description: string) => ({ runtime: { description } }) as const;
const eyebrow = runtime(
  "The line above a goal's target on its page, chosen by whether the goal is active or closed.",
);
const target = runtime(
  "A goal's target, chosen by the goal's direction, wherever the goal is listed or shown.",
);
const inferred = runtime(
  "The hint under Direction in the new goal form, chosen by the direction inferred from the latest reading.",
);

const date = (description: string) => ({ description, sample: "14 Mar 2026" });
const value = (description: string) => ({ description, sample: "82.4 kg" });
const count = (what: string) => ({ description: `How many ${what}`, sample: "3" });
const bound = (end: "lowest" | "highest", sample: string) => ({
  description: `The ${end} target allowed, already formatted`,
  sample,
});
const measurement = { description: "The goal's measurement's name", sample: "Weight" };
const goalTarget = value("The target with its unit, already formatted");
const latestValue = value("The latest reading with its unit, already formatted");
const latestDate = date("The date of the latest reading, already formatted");
const firstMet = date("The date the target was first met, already formatted");
const deadline = date("The goal's deadline, already formatted");
const closedOn = date("The date the goal was closed, already formatted");
const deadlineChange = (which: "previous" | "new", sample: string) => ({
  description: `The ${which} deadline, already formatted, or "None"`,
  sample,
});

/** Metadata for Goals' content entries, beside `goalsMessages`. */
export const goalsMetadata: ContentMetadata<keyof GoalsMessages> = {
  entries: {
    "modules.goals.lists": screenReaderText,
    "modules.goals.tab.active": { parameters: { count: count("goals are active") } },
    "modules.goals.tab.past": { parameters: { count: count("goals are closed") } },
    "modules.goals.past.caption": screenReaderText,
    "modules.goals.past.periodRange": {
      parameters: { from: date("The date the goal was set, already formatted"), to: closedOn },
    },
    "modules.goals.past.firstMet": { parameters: { date: firstMet } },
    "modules.goals.target.at_most": { ...target, parameters: { value: goalTarget } },
    "modules.goals.target.at_least": { ...target, parameters: { value: goalTarget } },
    "modules.goals.deadline.by": { parameters: { date: deadline } },
    "modules.goals.deadline.passed": { parameters: { date: deadline } },
    "modules.goals.current": { parameters: { value: latestValue, date: latestDate } },
    "modules.goals.remaining": {
      parameters: {
        value: value("How far the latest reading is from the target, with its unit, formatted"),
      },
    },
    "modules.goals.metOn": { parameters: { date: firstMet } },
    "modules.goals.edit.saved": notification,
    "modules.goals.close.action": closeDialog("action"),
    "modules.goals.close.title": closeDialog("title"),
    "modules.goals.close.description": closeDialog("description"),
    "modules.goals.close.noteTooLong": validationMessage,
    "modules.goals.close.closed": notification,
    "modules.goals.new.latest": { parameters: { value: latestValue, date: latestDate } },
    "modules.goals.new.directionInferred.at_most": {
      ...inferred,
      parameters: { latest: latestValue },
    },
    "modules.goals.new.directionInferred.at_least": {
      ...inferred,
      parameters: { latest: latestValue },
    },
    "modules.goals.new.saved": notification,
    "modules.goals.new.chooseMeasurement": validationMessage,
    "modules.goals.new.chooseDirection": validationMessage,
    "modules.goals.new.enterNumber": validationMessage,
    "modules.goals.new.outsideLimits": {
      ...validationMessage,
      parameters: { min: bound("lowest", "20 kg"), max: bound("highest", "300 kg") },
    },
    "modules.goals.new.outsideScale": {
      ...validationMessage,
      parameters: { min: bound("lowest", "1"), max: bound("highest", "10") },
    },
    "modules.goals.new.inPast": validationMessage,
    "modules.goals.detail.eyebrow.active": { ...eyebrow, parameters: { measurement } },
    "modules.goals.detail.eyebrow.closed": { ...eyebrow, parameters: { measurement } },
    "modules.goals.detail.progress": screenReaderText,
    "modules.goals.detail.closingNote": {
      parameters: {
        note: { description: "The note the user wrote when closing the goal", sample: "Made it!" },
      },
    },
    "modules.goals.tile.firstMet": { parameters: { date: firstMet } },
    "modules.goals.tile.periodEnd": { parameters: { date: closedOn } },
    "modules.goals.history.targetChanged": {
      parameters: {
        from: value("The previous target with its unit, already formatted"),
        to: { description: "The new target with its unit, already formatted", sample: "80.0 kg" },
      },
    },
    "modules.goals.history.deadlineChanged": {
      parameters: {
        from: deadlineChange("previous", "31 Mar 2026"),
        to: deadlineChange("new", "30 Apr 2026"),
      },
    },
  },
};
