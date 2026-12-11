import { createClient } from "@wellkin/client";

export { FailedResult, valueOf } from "@wellkin/client";

// In dev the client sends the dev user chosen in the toolbar; production has no dev user.
export const client = createClient(import.meta.env.DEV ? { devUserStorage: localStorage } : {});
