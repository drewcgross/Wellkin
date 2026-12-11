import { type Capability, coreCapabilities } from "@wellkin/core/server";

/** Every capability the server offers. Wellness modules' capabilities join core's here. */
export const serverCapabilities: readonly Capability[] = [...coreCapabilities];
