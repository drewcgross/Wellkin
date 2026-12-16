// Public entrypoint (@wellkin/account/server): the system module's server manifest (ADR 0009,
// ADR 0011). Only composition roots import it.
import { fileURLToPath } from "node:url";
import type { ServerModule } from "@wellkin/core/server";
import { accountMessages } from "./messages.ts";
import { accountMetadata } from "./src/messages-metadata.ts";
import { getAccount } from "./src/server/get-account.ts";
import { getAvatar } from "./src/server/get-avatar.ts";
import { getPersonalDetails } from "./src/server/get-personal-details.ts";
import { updatePersonalDetails } from "./src/server/update-personal-details.ts";

export const accountServer: ServerModule = {
  kind: "system",
  id: "account",
  name: "system.account.name",
  schema: "sys_account",
  migrations: fileURLToPath(new URL("./migrations", import.meta.url)),
  capabilities: [getAccount, getPersonalDetails, updatePersonalDetails, getAvatar],
  messages: accountMessages,
  messageMetadata: accountMetadata,
};
