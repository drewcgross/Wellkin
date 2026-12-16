// Public entrypoint (@wellkin/account/messages): the module's UI text, shared by its server and
// web manifests. English is the source of truth and, through `as const`, the key type.
export const accountMessages = {
  "system.account.name": "Account",
} as const;

export type AccountMessages = typeof accountMessages;
