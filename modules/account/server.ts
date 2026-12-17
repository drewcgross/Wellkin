// Public entrypoint (@wellkin/account/server): the system module's server manifest (ADR 0009,
// ADR 0011). Only composition roots import it.
import { fileURLToPath } from "node:url";
import type { ServerModule } from "@wellkin/core/server";
import { accountMessages } from "./messages.ts";
import { ACCOUNT_MODULE_ID } from "./src/account-terms.ts";
import { accountMetadata } from "./src/messages-metadata.ts";
import { chooseAvatar } from "./src/server/choose-avatar.ts";
import { getAccount } from "./src/server/get-account.ts";
import { getAvatar } from "./src/server/get-avatar.ts";
import { getPersonalDetails } from "./src/server/get-personal-details.ts";
import { removePicture } from "./src/server/remove-picture.ts";
import { updatePersonalDetails } from "./src/server/update-personal-details.ts";
import { uploadPicture } from "./src/server/upload-picture.ts";

export const accountServer: ServerModule = {
  kind: "system",
  id: ACCOUNT_MODULE_ID,
  name: "system.account.name",
  schema: "sys_account",
  migrations: fileURLToPath(new URL("./migrations", import.meta.url)),
  capabilities: [
    getAccount,
    getPersonalDetails,
    updatePersonalDetails,
    getAvatar,
    uploadPicture,
    chooseAvatar,
    removePicture,
  ],
  messages: accountMessages,
  messageMetadata: accountMetadata,
};
