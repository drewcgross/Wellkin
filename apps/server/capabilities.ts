import { appCapabilities, type Capability } from "@wellkin/core/server";
import { serverModules } from "./modules.ts";

/** Every capability the server offers: core's, then each module's. Validates the modules. */
export const serverCapabilities: readonly Capability[] = appCapabilities(serverModules);
