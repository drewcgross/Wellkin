// Training's text for what a routine says about itself: its time, muscles and equipment, in the
// list and on its page. Spread into `trainingMessages`. Copy says what a routine holds and needs,
// never whether it suits the user, and says what isn't known instead of leaving it out.
export const routineSummaryMessages = {
  "modules.training.routines.time.about": "About {time}",
  "modules.training.routines.time.none": "No time estimate",
  "modules.training.routines.muscles.more": "{muscles} +{count}",
  "modules.training.routines.muscles.partial": "{muscles} · Some muscles not specified",
  "modules.training.routines.muscles.stretched": "Stretches {muscles}",
  "modules.training.routines.muscles.secondary": "Secondary: {muscles}",
  "modules.training.routines.support": "Muscles and equipment",
  "modules.training.routines.support.stretches": "Stretches",
  "modules.training.routines.support.musclesUnspecified":
    "{unspecified, plural, one {# of {total} exercises doesn't say which muscles it works} other {# of {total} exercises don't say which muscles they work}}: {exercises}.",
  "modules.training.routines.support.sets": "Sets by muscle",
  "modules.training.routines.support.hideSets": "Hide sets by muscle",
  "modules.training.routines.equipment.additionalNeeded": "Additional equipment needed",
  "modules.training.routines.equipment.notFullySpecified": "Equipment not fully specified",
  "modules.training.routines.equipment.needed": "Equipment needed",
  "modules.training.routines.equipment.either": "{others} or {last}",
  "modules.training.routines.equipment.missing": "Not in your equipment: {equipment}",
  "modules.training.routines.equipment.missingFor":
    "Not in your equipment. Needed for {exercises}.",
  "modules.training.routines.equipment.has": "In your equipment: {equipment}.",
  "modules.training.routines.equipment.someUnspecified": "Some exercises don't say what they need.",
  "modules.training.routines.equipment.update": "Update your equipment",
  "modules.training.routines.equipment.notListed": "You haven't listed: {equipment}",
} as const;
