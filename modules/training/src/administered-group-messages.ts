// Groups of routines in the Training catalogue, where administrators maintain them: the list, the
// editor, and what a routine's own administration screens say of the groups it is in. It follows
// ADMIN_COPY_VOICE.md; spread into `trainingMessages`.
export const administeredGroupMessages = {
  "modules.training.administration.tabs.routineGroups": "Routine groups",
  "modules.training.administration.groups": "Routine groups",
  "modules.training.administration.groups.about":
    "Manage Wellkin routines designed to be used together.",
  "modules.training.administration.groups.new": "New group",
  "modules.training.administration.groups.empty": "No groups yet",
  "modules.training.administration.groups.empty.about":
    'A group puts Wellkin\'s routines together under one name, such as "Three-day full body". Users see it once it has at least {min} ready routines.',
  "modules.training.administration.groups.column.name": "Name",
  "modules.training.administration.groups.column.routines": "Routines",
  "modules.training.administration.groups.column.visibility": "User visibility",
  "modules.training.administration.groups.column.open": "Open",
  "modules.training.administration.groups.noneSeen": "No visible routines",
  "modules.training.administration.groups.visible": "Visible",
  "modules.training.administration.groups.hidden": "Hidden",
  "modules.training.administration.groups.retired": "Retired",
  "modules.training.administration.groups.why.tooFew": "Requires at least {min} routines",
  "modules.training.administration.groups.why.allRetired": "All routines are retired",
  "modules.training.administration.groups.why.notReady":
    "{count, plural, one {# routine not ready} other {# routines not ready}}",
  "modules.training.administration.groups.why.someSeen": "{seen} of {all} routines visible",
  "modules.training.administration.groups.why.retired": "{count, plural, other {# retired}}",

  "modules.training.administration.groups.edit": "Edit group",
  "modules.training.administration.groups.missing": "This group isn't available",
  "modules.training.administration.groups.missing.about":
    "Check the link, or find the group in the list.",
  "modules.training.administration.groups.missing.seeAll": "Go to Routine groups",
  "modules.training.administration.groups.page": "this new group",
  "modules.training.administration.groups.page.named": "{name}",
  "modules.training.administration.groups.actions": "Actions for this group",
  "modules.training.administration.groups.name": "Name",
  "modules.training.administration.groups.name.placeholder": "Name this group",
  "modules.training.administration.groups.name.missing": "Name the group to save it.",
  "modules.training.administration.groups.name.taken": "Another group has this name.",
  "modules.training.administration.groups.tooLong": "Use {max} characters or fewer.",
  "modules.training.administration.groups.routines": "Routines",
  "modules.training.administration.groups.routines.none":
    "No routines yet. Add them from the routine library.",
  "modules.training.administration.groups.routines.missing":
    "Add at least one routine to save this group.",
  "modules.training.administration.groups.routines.last":
    "A group keeps at least one routine. To take this one out, add another first, or retire the group.",
  "modules.training.administration.groups.routine.actions": "Actions for {name}",
  "modules.training.administration.groups.routine.remove": "Remove from group",
  "modules.training.administration.groups.routine.retired": "Users don't see it",
  "modules.training.administration.groups.routine.notReady": "Hides this group",
  "modules.training.administration.groups.routine.gone":
    "No longer in the catalogue. Remove it to save.",
  "modules.training.administration.groups.routine.someMuscles": "Some muscles not specified",
  "modules.training.administration.groups.moved": "{name} moved to position {position}",
  "modules.training.administration.groups.removed": "{name} removed",
  "modules.training.administration.groups.add": "Add routines",
  "modules.training.administration.groups.add.one": "Add {name}",

  "modules.training.administration.groups.reorder": "Reorder {name}",
  "modules.training.administration.groups.reorder.how":
    "Drag to change the order. Or press Space to pick the routine up, the arrow keys to move it, and Space to put it down. Escape cancels.",
  "modules.training.administration.groups.reorder.lifted":
    "{name} picked up. Use the arrow keys to move it.",
  "modules.training.administration.groups.reorder.at": "{name}, position {position} of {count}",
  "modules.training.administration.groups.reorder.dropped":
    "{name} put down at position {position}",
  "modules.training.administration.groups.reorder.back": "{name} put back",
  "modules.training.administration.groups.reorder.cancelled": "Move cancelled",

  "modules.training.administration.groups.library": "Routine library",
  "modules.training.administration.groups.library.close": "Close routine library",
  "modules.training.administration.groups.library.search": "Search routines",
  "modules.training.administration.groups.library.inGroup": "In this group",
  "modules.training.administration.groups.library.noMatch": "No routines match “{search}”.",
  "modules.training.administration.groups.library.noMatch.try":
    "Try another name. Retired routines aren't listed.",
  "modules.training.administration.groups.library.clear": "Clear search",
  "modules.training.administration.groups.library.empty": "No routines to add yet.",

  "modules.training.administration.groups.preview": "Routine preview",
  "modules.training.administration.groups.preview.close": "Close preview",
  "modules.training.administration.groups.preview.add": "Add to group",
  "modules.training.administration.groups.preview.open": "Open in Routines",
  "modules.training.administration.groups.preview.notReady": "Not ready to use yet",
  "modules.training.administration.groups.preview.retired":
    "Users don't see it in this group. It can't be added to others.",
  "modules.training.administration.groups.preview.toDo.exercise": "Add an exercise.",
  "modules.training.administration.groups.preview.toDo.emptySeries":
    "Add an exercise to series {number}.",
  "modules.training.administration.groups.preview.toDo.emptyInstruction":
    "Write the instruction left empty.",
  "modules.training.administration.groups.preview.toDo.removedExercise":
    "Replace the removed exercise.",

  "modules.training.administration.groups.coverage": "Primary muscle coverage",
  "modules.training.administration.groups.coverage.all":
    "Prescribed working sets across all routines, counting each routine once.",
  "modules.training.administration.groups.coverage.some":
    "{count, plural, one {Prescribed working sets across the # ready routine, counting each routine once.} other {Prescribed working sets across the # ready routines, counting each routine once.}}",
  "modules.training.administration.groups.coverage.leavesOut": "Leaves out {names}.",
  "modules.training.administration.groups.coverage.counted": "Primary, counted",
  "modules.training.administration.groups.coverage.notCounted": "Secondary, not counted",
  "modules.training.administration.groups.coverage.noSets": "No working sets to count.",
  "modules.training.administration.groups.coverage.noneReady": "No ready routines to count.",
  "modules.training.administration.groups.coverage.uncounted":
    "Activities without working sets: {exercises}.",
  "modules.training.administration.groups.coverage.incomplete": "Muscle information is incomplete",
  "modules.training.administration.groups.coverage.incomplete.of":
    "{exercises}. Unshaded muscles may still be worked.",
  "modules.training.administration.groups.coverage.incomplete.about":
    "Unshaded muscles may still be worked.",

  "modules.training.administration.groups.status.visible": "Visible to users",
  "modules.training.administration.groups.status.hidden": "Hidden from users",
  "modules.training.administration.groups.status.visibleFirst": "Visible after saving",
  "modules.training.administration.groups.status.hiddenFirst": "Hidden after saving",
  "modules.training.administration.groups.status.hides": "Visible now, hidden after saving",
  "modules.training.administration.groups.status.shows": "Hidden now, visible after saving",
  "modules.training.administration.groups.status.groupRetired":
    "This group is retired. Restore it to list it again.",
  "modules.training.administration.groups.status.notReady":
    "{count, plural, one {{names} is not ready to use.} other {{names} are not ready to use.}}",
  "modules.training.administration.groups.status.allRetired": "All routines are retired.",
  "modules.training.administration.groups.status.tooFew": "Requires at least {min} routines.",
  "modules.training.administration.groups.status.retired":
    "{count, plural, one {{names} is retired.} other {{names} are retired.}}",
  "modules.training.administration.groups.status.ready":
    "{count, plural, =2 {Both routines are ready to use.} other {All # routines are ready to use.}}",
  "modules.training.administration.groups.status.see": "Users see {routines}.",
  "modules.training.administration.groups.status.willSee": "Users will see {routines}.",
  "modules.training.administration.groups.status.seeAfter":
    "After saving, users will see {routines}.",
  "modules.training.administration.groups.status.someOf": "{seen} of {all} routines",
  "modules.training.administration.groups.status.review": "Review routine",

  "modules.training.administration.groups.saved": "Group saved",
  "modules.training.administration.groups.failure":
    "The group wasn't saved. Check your connection and try again.",
  "modules.training.administration.groups.failure.routineGone":
    "{name} is no longer in the catalogue, so nothing was saved. Remove it, then save again.",
  "modules.training.administration.groups.failure.tooMany":
    "There are as many routine groups as Wellkin can keep, so this one wasn't saved.",
  "modules.training.administration.groups.retireTitle": "Retire {name}?",
  "modules.training.administration.groups.retireDescription":
    "Users will no longer see this group. Its routines stay in the catalogue. Restore it to list it again.",
  "modules.training.administration.groups.saveFirst": "Save your changes first?",
  "modules.training.administration.groups.saveFirst.retire":
    "This group has unsaved changes. Save or discard them before you retire it.",
  "modules.training.administration.groups.saveFirst.restore":
    "This group has unsaved changes. Save or discard them before you restore it.",
  "modules.training.administration.groups.saveFirst.save": "Save changes",
  "modules.training.administration.groups.saveFirst.discard": "Discard changes",
  "modules.training.administration.groups.retiredToast": "Routine group retired",
  "modules.training.administration.groups.restoredToast": "Routine group restored",
  "modules.training.administration.groups.retireFailed": "Couldn't retire this group. Try again.",
  "modules.training.administration.groups.restoreFailed": "Couldn't restore this group. Try again.",

  "modules.training.administration.inGroups": "Routine groups",
  "modules.training.administration.inGroups.none": "This routine isn't in a group.",
  "modules.training.administration.inGroups.willHide": "Will be hidden from users",
  "modules.training.administration.inGroups.loadFailed":
    "The groups this routine is in couldn't be loaded.",
  "modules.training.administration.inGroups.hiddenToo": "These groups will be hidden too:",
} as const;
