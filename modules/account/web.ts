// Public entrypoint (@wellkin/account/web): the system module's web manifest (ADR 0009, ADR 0011).
// Only the SPA's composition root imports it; the Personal details tab loads lazily.
import type { WebModule } from "@wellkin/core/web";
import { accountMessages } from "./messages.ts";
import { accountFrame } from "./src/web/account-frame.tsx";
import { ACCOUNT_MODULE_ID } from "./src/account-terms.ts";
import { accountMetadata } from "./src/messages-metadata.ts";

const PERSONAL_DETAILS = "/account/personal";

export const accountWeb: WebModule = {
  kind: "system",
  id: ACCOUNT_MODULE_ID,
  routes: [],
  frame: accountFrame,
  accountTabs: [
    {
      label: "system.account.personalDetails.title",
      path: PERSONAL_DETAILS,
      route: async () => ({
        Component: (await import("./src/web/personal-details-page.tsx")).PersonalDetailsPage,
      }),
    },
  ],
  userMenu: [{ label: "system.account.personalDetails.title", path: PERSONAL_DETAILS }],
  messages: accountMessages,
  messageMetadata: accountMetadata,
};
