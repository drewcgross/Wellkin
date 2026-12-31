import { type EntryMetadata, type ParameterMetadata, Presentation } from "@wellkin/core";
import type { routineEditorMessages } from "./routine-editor-messages.ts";

const runtime = (description: string) => ({ runtime: { description } }) as const;
const aim = runtime("What a set aims at first, as the options of a select.");
const aimAt = runtime("Changes what one set aims at, in its menu.");
const values = (parameters: Readonly<Record<string, ParameterMetadata>>) => ({ parameters });
const number = values({ number: { description: "Which set of its kind, from 1", sample: "2" } });
const exercise = values({
  name: { description: "The exercise's name", sample: "Barbell back squat" },
});
const done = values({
  name: { description: "The step or set it was done to", sample: "Push-up" },
});
const stepName = values({
  name: { description: "The step's kind, as it is named", sample: "Warm-up" },
});
const bounds = values({
  min: { description: "The least it takes", sample: "1" },
  max: { description: "The most it takes", sample: "50" },
});
const max = (description: string, sample: string) => values({ max: { description, sample } });

const search = values({
  search: { description: "What the user typed in the search", sample: "zercher" },
});

/** Metadata for `routineEditorMessages`. */
export const routineEditorMetadata: {
  readonly [Key in keyof typeof routineEditorMessages]?: EntryMetadata;
} = {
  "modules.training.routines.editor.breadcrumb": { presentation: Presentation.ScreenReaderText },
  "modules.training.routines.editor.page.named": values({
    name: { description: "The routine's name, in a sentence", sample: "Leg day" },
  }),
  "modules.training.routines.editor.assistanceUnit": values({
    unit: { description: "The unit the assistance is in", sample: "kg" },
  }),
  "modules.training.routines.editor.sets": values({
    count: { description: "How many sets; the number is in the field before it", sample: 3 },
  }),
  "modules.training.routines.editor.aimAt.reps": aimAt,
  "modules.training.routines.editor.aimAt.time": aimAt,
  "modules.training.routines.editor.aimAt.distance": aimAt,
  "modules.training.routines.editor.aimAt.duration": aimAt,
  "modules.training.routines.editor.aimAt.to_failure": aimAt,
  "modules.training.routines.editor.each": values({
    distance: { description: "The distance every set goes, with its unit", sample: "100 m" },
  }),
  "modules.training.routines.editor.distanceHeading": values({
    unit: { description: "The unit distances are shown in", sample: "km" },
  }),
  "modules.training.routines.editor.paceHeading": values({
    distance: { description: "The distance a pace is per", sample: "100 m" },
  }),
  "modules.training.routines.editor.warmUpRun": values({
    run: { description: "Warm-up sets in a row that are the same", sample: "2 × 5 reps · 40 kg" },
  }),
  "modules.training.routines.editor.moreRuns": values({
    count: { description: "How many more kinds of set there are", sample: "2" },
  }),
  "modules.training.routines.editor.valuesToFix": values({
    count: { description: "How many values in the closed sets can't be saved", sample: 2 },
  }),
  "modules.training.routines.editor.aim.reps": aim,
  "modules.training.routines.editor.aim.time": aim,
  "modules.training.routines.editor.aim.distance": aim,
  "modules.training.routines.editor.aim.duration": aim,
  "modules.training.routines.editor.aim.to_failure": aim,
  "modules.training.routines.editor.unitHeading": values({
    unit: { description: "The unit loads are shown in", sample: "kg" },
  }),
  "modules.training.routines.editor.ofSet": values({
    field: { description: "The column's heading", sample: "Reps" },
    set: { description: "The set's name", sample: "Set 1" },
  }),
  "modules.training.routines.editor.recoveryAfter.working": number,
  "modules.training.routines.editor.recoveryAfter.warm_up": number,
  "modules.training.routines.editor.recoveryNoteAfter.working": number,
  "modules.training.routines.editor.recoveryNoteAfter.warm_up": number,
  "modules.training.routines.editor.noteOn.working": number,
  "modules.training.routines.editor.noteOn.warm_up": number,
  "modules.training.routines.editor.actionsFor.working": number,
  "modules.training.routines.editor.actionsFor.warm_up": number,
  "modules.training.routines.editor.shortWarmUp": number,
  "modules.training.routines.editor.actionsFor": done,
  "modules.training.routines.editor.done.added": done,
  "modules.training.routines.editor.done.duplicated": done,
  "modules.training.routines.editor.done.movedUp": done,
  "modules.training.routines.editor.done.movedDown": done,
  "modules.training.routines.editor.done.warmUp": done,
  "modules.training.routines.editor.done.removed": done,
  "modules.training.routines.editor.library.after": values({
    number: { description: "The step's number", sample: "2" },
    name: { description: "The step's name", sample: "Barbell back squat" },
  }),
  "modules.training.routines.editor.library.add": exercise,
  "modules.training.routines.editor.library.showMore.count": values({
    count: { description: "How many more exercises the group has", sample: "58" },
  }),
  "modules.training.routines.editor.library.filtered": values({
    count: { description: "How many exercises are left", sample: "8 exercises" },
    filters: { description: "How many filters are on", sample: "2 filters on" },
  }),
  "modules.training.routines.editor.library.noMatch.both": search,
  "modules.training.routines.editor.library.noMatch.search": search,
  "modules.training.routines.editor.library.preview.close": exercise,
  "modules.training.routines.editor.library.preview.about": exercise,
  "modules.training.routines.editor.invalid.count": bounds,
  "modules.training.routines.editor.invalid.bounds": bounds,
  "modules.training.routines.editor.invalid.time": max("The most hours it takes", "6"),
  "modules.training.routines.editor.invalid.pace": values({
    limits: {
      description: "The fastest and slowest pace it takes",
      sample: "0:10–180:00 min/km",
    },
  }),
  "modules.training.routines.editor.invalid.tooLong": max("The most characters it takes", "500"),
  "modules.training.routines.editor.fix.sets": exercise,
  "modules.training.routines.editor.fix.repetitions": exercise,
  "modules.training.routines.editor.fix.hold": exercise,
  "modules.training.routines.editor.fix.distance": exercise,
  "modules.training.routines.editor.fix.duration": exercise,
  "modules.training.routines.editor.fix.pace": exercise,
  "modules.training.routines.editor.fix.time": stepName,
  "modules.training.routines.editor.fix.text": stepName,
  "modules.training.routines.editor.fix.load": exercise,
  "modules.training.routines.editor.fix.assistance": exercise,
  "modules.training.routines.editor.fix.setting": exercise,
  "modules.training.routines.editor.fix.reps-in-reserve": exercise,
  "modules.training.routines.editor.fix.recovery": exercise,
  "modules.training.routines.editor.fix.recovery.note": exercise,
  "modules.training.routines.editor.fix.note": exercise,
  "modules.training.routines.editor.fix.other": exercise,
  "modules.training.routines.editor.fix.tooManySteps": max("The most steps", "100"),
  "modules.training.routines.editor.fix.tooManySets": max("The most sets", "500"),
  "modules.training.routines.editor.failure.exerciseChanged": exercise,
  "modules.training.routines.editor.failure.exerciseGone": exercise,
};
