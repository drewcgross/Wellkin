import { type EntryMetadata, Presentation } from "@wellkin/core";
import type { routineLifecycleMessages } from "./routine-lifecycle-messages.ts";

const notification = { presentation: Presentation.Notification } as const;

/** Metadata for `routineLifecycleMessages`. */
export const routineLifecycleMetadata: {
  readonly [Key in keyof typeof routineLifecycleMessages]?: EntryMetadata;
} = {
  "modules.training.routines.actions": { presentation: Presentation.ScreenReaderText },
  "modules.training.routines.copying": {
    runtime: { description: "On the Make a copy button while the copy is being made." },
  },
  "modules.training.routines.copyName": {
    runtime: { description: "What a copy of a routine is called." },
    parameters: {
      name: { description: "The original's name, as written", sample: "Upper body strength" },
    },
  },
  "modules.training.routines.copiedEarlier": notification,
  "modules.training.routines.copyFailed": notification,
  "modules.training.routines.copyTooMany": notification,
  "modules.training.routines.retireFailed": notification,
  "modules.training.routines.restoreFailed": notification,
  "modules.training.routines.retiredToast": notification,
  "modules.training.routines.restoredToast": notification,
};
