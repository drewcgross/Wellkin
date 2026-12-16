// Public entrypoint (@wellkin/account/web): the system module's web manifest (ADR 0009, ADR 0011).
// Only the SPA's composition root imports it.
import type { WebModule } from "@wellkin/core/web";
import { accountMessages } from "./messages.ts";
import { accountFrame } from "./src/web/account-frame.tsx";

export const accountWeb: WebModule = {
  kind: "system",
  id: "account",
  routes: [],
  frame: accountFrame,
  messages: accountMessages,
};
