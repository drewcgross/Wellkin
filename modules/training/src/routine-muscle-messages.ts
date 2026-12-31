/**
 * Finding routines by the muscles they work: what to work, what to avoid, and what each routine
 * found says of them. Spread into `trainingMessages`. The words say what a routine contains, never
 * what to train or what suits the user.
 */
export const routineMuscleMessages = {
  "modules.training.routines.byMuscle": "Muscles",
  "modules.training.routines.byMuscle.mode": "What to do with the muscles you choose",
  "modules.training.routines.byMuscle.work": "Work",
  "modules.training.routines.byMuscle.work.about": "Choose the muscles you want to work.",
  "modules.training.routines.byMuscle.avoid": "Avoid",
  "modules.training.routines.byMuscle.avoid.about":
    "Choose muscles to leave out. Routines that primarily work them are hidden.",
  "modules.training.routines.byMuscle.names": "Choose by name",
  "modules.training.routines.byMuscle.on":
    "{count, plural, one {# muscle chosen} other {# muscles chosen}}",
  "modules.training.routines.byMuscle.clear": "Clear muscles",
  "modules.training.routines.byMuscle.chosen.work": "Work: {muscle}",
  "modules.training.routines.byMuscle.chosen.avoid": "Avoid: {muscle}",
  "modules.training.routines.byMuscle.primarily": "Primarily works {muscles}",
  "modules.training.routines.byMuscle.secondarily": "Secondarily works {muscles}",
  "modules.training.routines.byMuscle.these": "these muscles",
  "modules.training.routines.byMuscle.sets":
    "{count, plural, one {# set} other {# sets}} for {muscles}",
  "modules.training.routines.byMuscle.hidden":
    "{count, plural, one {# hidden because its muscles aren't all specified} other {# hidden because their muscles aren't all specified}}",
  "modules.training.routines.byMuscle.find": "Find routines by muscle",
  "modules.training.routines.byMuscle.from": "Primary muscles in",
  "modules.training.routines.byMuscle.from.stretched": "Muscles stretched in",
  "modules.training.routines.byMuscle.from.work": "Work these",
  "modules.training.routines.byMuscle.from.avoid": "Avoid these",
  "modules.training.routines.byMuscle.from.stop": "Stop showing these muscles",
} as const;
