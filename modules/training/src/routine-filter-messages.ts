/**
 * The Routines list's filters, what is chosen in them and the way to them from a routine. Spread
 * into `trainingMessages`. A filter's own values reuse the words the list shows for them.
 */
export const routineFilterMessages = {
  "modules.training.routines.filters.equipment.about": "Then you can find routines that fit it.",
  "modules.training.routines.filters.time": "Time",
  "modules.training.routines.filters.time.short": "Up to 30 min",
  "modules.training.routines.filters.time.medium": "30 to 60 min",
  "modules.training.routines.filters.time.long": "Over 60 min",
  "modules.training.routines.filters.level": "Level",
  "modules.training.routines.filters.level.unspecified": "Not specified",
  "modules.training.routines.filters.chosen": "Chosen filters",
  "modules.training.routines.filters.chosen.count": "{count} chosen",
  "modules.training.routines.filters.chosen.level": "Level: {level}",
  "modules.training.routines.filters.chosen.activity": "Activity: {activity}",
  "modules.training.routines.filters.chosen.tag": "Tag: {tag}",
  "modules.training.routines.filters.chosen.remove": "Remove {filter}",
  "modules.training.routines.filters.hidden.equipment":
    "{count} hidden because some equipment isn't specified",
  "modules.training.routines.filters.equipment.loadFailed": "Your equipment couldn't be loaded.",
  "modules.training.routines.equipment.findFitting": "Find routines that fit",
} as const;
