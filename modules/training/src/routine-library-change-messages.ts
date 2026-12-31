/**
 * What a routine says when an exercise it uses changed in the library, was retired or was removed.
 * Spread into `trainingMessages`.
 */
export const routineLibraryChangeMessages = {
  "modules.training.routines.libraryChange.retired":
    "Retired from the library. It stays here until you replace it.",
  "modules.training.routines.libraryChange.retired.system":
    "Retired from the library. Make a copy to replace it.",
  "modules.training.routines.libraryChange.removed":
    "This exercise was removed. Its targets are kept.",
  "modules.training.routines.libraryChange.replace": "Replace",
  "modules.training.routines.libraryChange.replace.named": "Replace {name}",
  "modules.training.routines.libraryChange.updated": "Updated in the library: {changes}.",
  "modules.training.routines.libraryChange.gained": "now records {fields}",
  "modules.training.routines.libraryChange.lost": "no longer records {fields}",
  "modules.training.routines.libraryChange.laterality.bilateral": "now both sides together",
  "modules.training.routines.libraryChange.laterality.unilateral": "now one side at a time",
  "modules.training.routines.libraryChange.laterality.alternating": "now alternating sides",
  "modules.training.routines.libraryChange.loadBasis.total": "load is now the total",
  "modules.training.routines.libraryChange.loadBasis.per_implement": "load is now per implement",
  "modules.training.routines.libraryChange.distanceScale.short":
    "distance is now in meters or yards",
  "modules.training.routines.libraryChange.distanceScale.long":
    "distance is now in kilometers or miles",
  "modules.training.routines.libraryChange.review": "Review changes",
  "modules.training.routines.libraryChange.review.title": "Review changes to {name}",
  "modules.training.routines.libraryChange.review.about":
    "It changed in the library after you added it here. This routine keeps it as it was until you use what's current.",
  "modules.training.routines.libraryChange.review.before": "Before",
  "modules.training.routines.libraryChange.review.now": "Now",
  "modules.training.routines.libraryChange.review.removed": "Targets that will be removed",
  "modules.training.routines.libraryChange.review.check": "Targets to check",
  "modules.training.routines.libraryChange.review.check.about":
    "Their numbers stay as they are, but count something else now.",
  "modules.training.routines.libraryChange.review.kept": "Your targets stay as they are.",
  "modules.training.routines.libraryChange.review.useCurrent": "Use current",
  "modules.training.routines.libraryChange.done.updated": "{name} updated",
  "modules.training.routines.libraryChange.done.replaced": "{name} replaced with {other}",
  "modules.training.routines.libraryChange.replacing": "Replacing",
  "modules.training.routines.libraryChange.replaceWith": "Replace with {name}",
  "modules.training.routines.libraryChange.replaceWith.this": "Replace with this exercise",
  "modules.training.routines.libraryChange.replaceWith.title": "Replace with {name}?",
  "modules.training.routines.libraryChange.replaceWith.removed":
    "These targets mean something else for {name}, so they will be removed:",
  "modules.training.routines.libraryChange.replaceWith.notRecorded":
    "{name} doesn't record these targets, so they will be removed:",
  "modules.training.routines.libraryChange.targets": "{field}: {values}",
  "modules.training.routines.libraryChange.failure":
    "{name} changed in the library, so nothing was saved. Review its changes, then save again.",
  "modules.training.routines.includesRetired": "Includes a retired exercise",
} as const;
