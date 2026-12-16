// Dev-only entrypoint of @wellkin/core: the `/api/dev` contract. Only dev-tools (the caller) and
// the server's dev composition may import it; dependency-cruiser enforces that.
export type { DevUser } from "./src/dev/dev-api.ts";
export {
  DEV_API_PREFIX,
  DEV_USERS_PATH,
  devUserSchema,
  devUsersSchema,
} from "./src/dev/dev-api.ts";
export type {
  FiledFinding,
  FindingContext,
  FindingFailure,
  FindingRequest,
  FindingScreenshot,
  Ticket,
} from "./src/dev/findings-api.ts";
export {
  DEV_FINDINGS_PATH,
  DEV_TICKETS_PATH,
  FindingErrorCode,
  FindingKind,
  filedFindingSchema,
  findingFailureSchema,
  findingRequestSchema,
  ticketSchema,
  ticketsSchema,
} from "./src/dev/findings-api.ts";
