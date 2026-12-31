/** Copying, retiring and restoring a routine. Spread into `trainingMessages`. */
export const routineLifecycleMessages = {
  "modules.training.routines.actions": "More actions",
  "modules.training.routines.copying": "Copying…",
  "modules.training.routines.copyName": "{name} (copy)",
  "modules.training.routines.copied":
    "Copied to your routines. Changing it won't change the original.",
  "modules.training.routines.copiedEarlier":
    "This routine was already copied. Changes made to it since aren't in the copy.",
  "modules.training.routines.copyFailed": "Couldn't copy this routine. Try again.",
  "modules.training.routines.copyTooMany":
    "You have as many routines as Wellkin can keep, so this one wasn't copied.",
  "modules.training.routines.retireFailed": "Couldn't retire this routine. Try again.",
  "modules.training.routines.restoreFailed": "Couldn't restore this routine. Try again.",
  "modules.training.routines.retiredToast": "Routine retired",
  "modules.training.routines.restoredToast": "Routine restored",
  "modules.training.routines.retiredNote":
    "Retired: it isn't listed with your routines. Restore it to bring it back.",
  "modules.training.routines.retiredNote.system":
    "Retired: Wellkin no longer offers this routine. You can keep using it.",
  "modules.training.routines.allRetired": "All your routines are retired.",
  "modules.training.routines.showRetired": "Show retired routines",
} as const;
