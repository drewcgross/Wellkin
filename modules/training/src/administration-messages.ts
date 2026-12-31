// The Training catalogue's text, where administrators maintain Training's system data. It follows
// ADMIN_COPY_VOICE.md; spread into `trainingMessages`.
export const administrationMessages = {
  "modules.training.administration.title": "Training catalogue",
  "modules.training.administration.tabs.exercises": "Exercises",
  "modules.training.administration.tabs.routines": "Routines",
  "modules.training.administration.tabs.equipment": "Equipment",
  "modules.training.administration.tabs.activityCategories": "Activity categories",
  "modules.training.administration.tabs.families": "Exercise families",
  "modules.training.administration.tabs.builtIn": "Built-in definitions",
  "modules.training.administration.notFound": "Page not found",
  "modules.training.administration.notFoundDetail": "There's nothing at this address.",
  "modules.training.administration.home": "Go to Home",
  "modules.training.administration.exercises.choose":
    "Choose a system exercise to edit, retire or restore it. Changes show in every user's library at once.",
  "modules.training.administration.exercises.retireTitle": "Retire {name}?",
  "modules.training.administration.exercises.retireDescription":
    "It leaves every user's library at once. Restore it to list it again.",
  "modules.training.administration.exercises.retiredNote":
    "Retired: not listed in any user's library. Restore it to list it again.",
  "modules.training.administration.usedIn": "Used in routines",
  "modules.training.administration.usedIn.none": "No system routine uses this exercise.",
  "modules.training.administration.usedIn.olderMeaning": "Uses an older version of this exercise",
  "modules.training.administration.usedIn.loadFailed":
    "The routines that use this exercise couldn't be loaded.",
  "modules.training.administration.routines.notReady": "Not ready",
  "modules.training.administration.routines.allRetired": "All routines are retired.",
  "modules.training.administration.routines.retireTitle": "Retire {name}?",
  "modules.training.administration.routines.retireDescription":
    "Users can't find it any more. Anyone already using it can keep using it.",
  "modules.training.administration.routines.hideTitle": "Save and hide from users?",
  "modules.training.administration.routines.hideDescription":
    "{name} won't be ready to use, so users won't find it in their routines.",
  "modules.training.administration.routines.tooMany":
    "There are as many system routines as Wellkin can keep, so this one wasn't saved.",
  "modules.training.administration.routines.retiredNote":
    "Retired: users can't find it. Restore it to list it again.",
  "modules.training.administration.images.licence":
    "Image licensing is the administrator's responsibility: add only images Wellkin has the right to use.",
  "modules.training.administration.equipment.description":
    "Equipment an exercise can need. Users choose from these when they say what equipment they have.",
  "modules.training.administration.activityCategories.description":
    "The library groups exercises by activity category, in this order. New categories go last.",
  "modules.training.administration.families.description":
    "Exercise families group an exercise with its variations.",
  "modules.training.administration.equipment.add": "Add equipment",
  "modules.training.administration.activityCategories.add": "Add activity category",
  "modules.training.administration.families.add": "Add exercise family",
  "modules.training.administration.equipment.empty": "No equipment yet.",
  "modules.training.administration.activityCategories.empty": "No activity categories yet.",
  "modules.training.administration.families.empty": "No exercise families yet.",
  "modules.training.administration.list.equipment": "Equipment",
  "modules.training.administration.list.activityCategories": "Activity categories",
  "modules.training.administration.list.families": "Exercise families",
  "modules.training.administration.item.retired": "Retired",
  "modules.training.administration.item.actions": "Actions for {name}",
  "modules.training.administration.item.rename": "Rename",
  "modules.training.administration.item.retire": "Retire",
  "modules.training.administration.item.restore": "Restore",
  "modules.training.administration.retireTitle": "Retire {name}?",
  "modules.training.administration.retireDescription":
    "It stays on the exercises that already name it, but isn't offered for new ones. Restore it to offer it again.",
  "modules.training.administration.name": "Name",
  "modules.training.administration.name.blank": "Enter a name.",
  "modules.training.administration.name.tooLong": "Use at most {max} characters.",
  "modules.training.administration.name.taken": "Another item in this list has this name.",
  "modules.training.administration.add": "Add",
  "modules.training.administration.renameTitle": "Rename {name}",
  "modules.training.administration.renameSave": "Save name",
  "modules.training.administration.added": "{name} added",
  "modules.training.administration.renamed": "Renamed to {name}",
  "modules.training.administration.retiredToast": "{name} retired; not offered for new exercises",
  "modules.training.administration.restored": "{name} restored; offered for new exercises again",
  "modules.training.administration.builtIn.description":
    "Muscle groups and performance fields ship with Wellkin releases, because artwork or behaviour is attached to them. They can't be changed here.",
  "modules.training.administration.builtIn.muscleGroups": "Muscle groups",
  "modules.training.administration.builtIn.performanceFields": "Performance fields",
} as const;
