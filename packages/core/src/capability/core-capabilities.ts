import { prefsGet } from "../prefs/prefs-get.ts";
import { prefsUpdate } from "../prefs/prefs-update.ts";
import { userGet } from "../user/user-get.ts";
import type { Capability } from "./capability.ts";

/** Every capability core itself declares; composition roots add each module's. */
export const coreCapabilities: readonly Capability[] = [prefsGet, prefsUpdate, userGet];
