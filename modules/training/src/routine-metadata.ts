import type { EntryMetadata } from "@wellkin/core";
import type { routineMessages } from "./routine-messages.ts";

const runtime = (description: string) => ({ runtime: { description } }) as const;
const group = runtime("A heading routines are listed under, worked out from their exercises.");
const level = runtime("A routine's level, in the list and under its name.");
const step = runtime("What a step on a routine's page is, beside its time or its words.");
const series = runtime("What a series is called, worked out from the exercises in it.");
const hint = runtime("How to go through a series' exercises, under how many rounds it has.");
const toFinish = runtime("Something left to do before a routine is ready to use, on its page.");
const column = runtime("A column's heading in the table of an exercise's sets.");
const range = {
  low: { description: "The lower end", sample: "8" },
  high: { description: "The higher end", sample: "10" },
} as const;
const hours = { description: "Whole hours of an estimate", sample: "1" } as const;
const minutes = {
  description: "Minutes of an estimate, past the hour if any",
  sample: "15",
} as const;
const unit = { description: "The unit loads are shown in", sample: "kg" } as const;
const ordinal = (description: string) => ({
  parameters: { number: { description, sample: "2" } },
});
const time = (description: string) => ({
  parameters: { time: { description, sample: "1:30" } },
});
const count = (description: string, sample = 3) => ({
  parameters: { count: { description, sample } },
});

/** Metadata for `routineMessages`. */
export const routineMetadata: { readonly [Key in keyof typeof routineMessages]?: EntryMetadata } = {
  "modules.training.routines.count": count("How many routines are listed", 11),
  "modules.training.routines.exercises": count("How many different exercises the routine uses", 4),
  "modules.training.routines.group.full_body": group,
  "modules.training.routines.group.upper_body": group,
  "modules.training.routines.group.lower_body": group,
  "modules.training.routines.group.core_and_hips": group,
  "modules.training.routines.group.cardio": group,
  "modules.training.routines.group.mobility": group,
  "modules.training.routines.group.mixed": group,
  "modules.training.routines.group.not_ready": group,
  "modules.training.routines.level.beginner": level,
  "modules.training.routines.level.intermediate": level,
  "modules.training.routines.level.advanced": level,
  "modules.training.routines.position": {
    parameters: {
      position: { description: "The open routine's place in the results", sample: "3" },
      count: { description: "How many routines the results hold", sample: "11" },
    },
  },
  "modules.training.routines.toFinish": count("How many things are left to finish", 2),
  "modules.training.routines.toFinish.name": toFinish,
  "modules.training.routines.toFinish.exercise": toFinish,
  "modules.training.routines.toFinish.emptySeries": ordinal("The empty series' number"),
  "modules.training.routines.toFinish.emptyInstruction": toFinish,
  "modules.training.routines.toFinish.removedExercise": {
    ...toFinish,
    parameters: {
      step: { description: "The step's number, with its letter in a series", sample: "2b" },
    },
  },
  "modules.training.routines.step.warm_up": step,
  "modules.training.routines.step.cooldown": step,
  "modules.training.routines.step.rest": step,
  "modules.training.routines.step.instruction": step,
  "modules.training.routines.series.superset": series,
  "modules.training.routines.series.intervals": series,
  "modules.training.routines.series.series": series,
  "modules.training.routines.series.superset.hint": hint,
  "modules.training.routines.series.intervals.hint": hint,
  "modules.training.routines.series.series.hint": hint,
  "modules.training.routines.series.rounds": count("How many rounds; the number shows beside it"),
  "modules.training.routines.series.round": ordinal("Which round, counting from 1"),
  "modules.training.routines.series.thenRecover": time("The recovery between rounds"),
  "modules.training.routines.sets.warmUp": count("How many warm-up sets", 2),
  "modules.training.routines.sets.working": count("How many working sets"),
  "modules.training.routines.sets.total": count("How many sets, none with a target"),
  "modules.training.routines.sets.run": {
    parameters: {
      count: { description: "How many sets in a row share the targets", sample: "3" },
      targets: { description: "What each aims at, already joined", sample: "8 reps · 60 kg" },
    },
  },
  "modules.training.routines.sets.recovery": time("The recovery between sets"),
  "modules.training.routines.sets.notes": count("How many of the sets have a note", 2),
  "modules.training.routines.set.working": ordinal("Which working set, counting from 1"),
  "modules.training.routines.set.warmUp": ordinal("Which warm-up set, counting from 1"),
  "modules.training.routines.set.note": {
    parameters: { set: { description: "The set's name", sample: "Set 1" } },
  },
  "modules.training.routines.column.repetitions": column,
  "modules.training.routines.column.load": { parameters: { unit } },
  "modules.training.routines.column.assistance": { parameters: { unit } },
  "modules.training.routines.column.setting": column,
  "modules.training.routines.column.hold": column,
  "modules.training.routines.column.duration": column,
  "modules.training.routines.column.distance": column,
  "modules.training.routines.column.pace": column,
  "modules.training.routines.column.reps-in-reserve": column,
  "modules.training.routines.value.reps": count("How many reps to aim for", 8),
  "modules.training.routines.value.repsRange": { parameters: range },
  "modules.training.routines.value.range": { parameters: range },
  "modules.training.routines.value.assistance": {
    parameters: { load: { description: "How much help, with its unit", sample: "20 kg" } },
  },
  "modules.training.routines.value.inReserve": {
    parameters: { value: { description: "Reps left to do, or a range of them", sample: "2" } },
  },
  "modules.training.routines.value.hours": { parameters: { hours } },
  "modules.training.routines.value.hoursMinutes": { parameters: { hours, minutes } },
  "modules.training.routines.value.minutes": { parameters: { minutes } },
  "modules.training.routines.estimate.duration": {
    parameters: {
      value: { description: "How long the distance takes at its pace", sample: "6:00–6:30" },
    },
  },
  "modules.training.routines.estimate.distance": {
    parameters: {
      value: { description: "How far the time goes at its pace", sample: "2.0–2.7 km" },
    },
  },
};
