import { type EntryMetadata, Presentation } from "@wellkin/core";
import type { administeredGroupMessages } from "./administered-group-messages.ts";

const group = { description: "The group's name", sample: "Three-day full body" };
const routine = { description: "The routine's name", sample: "Upper body two" };
const min = { description: "The fewest routines a group shows users", sample: "2" };
const names = {
  description: "The names of the routines it is true of, as one phrase",
  sample: "Full body one and Upper body two",
};
const position = { description: "Where the routine now is, counted from 1", sample: "2" };
const exercises = {
  description: "The names of the exercises it is true of, as one phrase",
  sample: "Running and Walking",
};
const count = { description: "How many routines it is true of", sample: "1" };
const all = { description: "How many routines the group has", sample: "7" };
const seen = { description: "How many of them users see", sample: "6" };
const statusTitle = {
  runtime: {
    description: "Whether users see the group on screen, and once it is saved if that differs.",
  },
};
const seenRoutines = {
  parameters: {
    routines: {
      description: "The routines users see: their names as one phrase, or how many of them",
      sample: "Full body one and Upper body strength",
    },
  },
};
const notification = { presentation: Presentation.Notification };
const runtime = (description: string) => ({ runtime: { description } });
const saveFirst = runtime("Asked before retiring or restoring a group with unsaved changes.");

/** Metadata for `administeredGroupMessages`. */
export const administeredGroupMetadata: {
  readonly [Key in keyof typeof administeredGroupMessages]?: EntryMetadata;
} = {
  "modules.training.administration.groups.empty.about": { parameters: { min } },
  "modules.training.administration.groups.why.tooFew": { parameters: { min } },
  "modules.training.administration.groups.why.notReady": { parameters: { count } },
  "modules.training.administration.groups.why.someSeen": { parameters: { seen, all } },
  "modules.training.administration.groups.why.retired": { parameters: { count } },
  "modules.training.administration.groups.page": runtime(
    "Stands for a new group in the question asked on leaving it unsaved.",
  ),
  "modules.training.administration.groups.page.named": {
    ...runtime("Stands for a saved group in the question asked on leaving it unsaved."),
    parameters: { name: group },
  },
  "modules.training.administration.groups.tooLong": {
    parameters: { max: { description: "The most characters it may have", sample: "80" } },
  },
  "modules.training.administration.groups.routine.actions": { parameters: { name: routine } },
  "modules.training.administration.groups.moved": {
    parameters: {
      name: routine,
      position,
    },
  },
  "modules.training.administration.groups.removed": { parameters: { name: routine } },
  "modules.training.administration.groups.add.one": { parameters: { name: routine } },
  "modules.training.administration.groups.reorder": { parameters: { name: routine } },
  "modules.training.administration.groups.reorder.lifted": { parameters: { name: routine } },
  "modules.training.administration.groups.reorder.at": {
    parameters: {
      name: routine,
      position,
      count: { description: "How many routines the group has", sample: "3" },
    },
  },
  "modules.training.administration.groups.reorder.dropped": {
    parameters: { name: routine, position },
  },
  "modules.training.administration.groups.reorder.back": { parameters: { name: routine } },
  "modules.training.administration.groups.library.noMatch": {
    parameters: { search: { description: "What was searched for", sample: "Mobiltiy" } },
  },
  "modules.training.administration.groups.preview.toDo.emptySeries": {
    parameters: { number: { description: "The series' number in the routine", sample: "1" } },
  },
  "modules.training.administration.groups.coverage.some": {
    parameters: { count: { description: "How many routines it counts", sample: "2" } },
  },
  "modules.training.administration.groups.coverage.leavesOut": { parameters: { names } },
  "modules.training.administration.groups.coverage.uncounted": {
    parameters: { exercises },
  },
  "modules.training.administration.groups.coverage.incomplete.of": {
    parameters: { exercises },
  },
  "modules.training.administration.groups.status.visible": statusTitle,
  "modules.training.administration.groups.status.hidden": statusTitle,
  "modules.training.administration.groups.status.visibleFirst": statusTitle,
  "modules.training.administration.groups.status.hiddenFirst": statusTitle,
  "modules.training.administration.groups.status.hides": statusTitle,
  "modules.training.administration.groups.status.shows": statusTitle,
  "modules.training.administration.groups.status.notReady": { parameters: { count, names } },
  "modules.training.administration.groups.status.tooFew": { parameters: { min } },
  "modules.training.administration.groups.status.retired": { parameters: { count, names } },
  "modules.training.administration.groups.status.ready": { parameters: { count: all } },
  "modules.training.administration.groups.status.see": seenRoutines,
  "modules.training.administration.groups.status.willSee": seenRoutines,
  "modules.training.administration.groups.status.seeAfter": seenRoutines,
  "modules.training.administration.groups.status.someOf": { parameters: { seen, all } },
  "modules.training.administration.groups.failure.routineGone": { parameters: { name: routine } },
  "modules.training.administration.groups.retireTitle": { parameters: { name: group } },
  "modules.training.administration.groups.saveFirst.retire": saveFirst,
  "modules.training.administration.groups.saveFirst.restore": saveFirst,
  "modules.training.administration.groups.retiredToast": notification,
  "modules.training.administration.groups.restoredToast": notification,
  "modules.training.administration.groups.retireFailed": notification,
  "modules.training.administration.groups.restoreFailed": notification,
};
