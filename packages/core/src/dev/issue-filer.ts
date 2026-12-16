import {
  type FiledFinding,
  FindingErrorCode,
  type FindingRequest,
  type Ticket,
} from "./findings-api.ts";

/** The commit and branch the server runs from; null where git can't say (e.g. a detached HEAD). */
export interface SourceRevision {
  commitSha: string | null;
  branch: string | null;
}

/** A Finding as the server files it: what the toolbar sent, plus the server's revision. */
export interface Finding extends FindingRequest {
  revision: SourceRevision;
}

/**
 * The port that turns a Finding into a GitHub issue, and lists the tickets it can be linked to. Fails by throwing `IssueFilerError` with a
 * reason the toolbar shows as it is; any other error is a defect in the filer.
 */
export interface IssueFiler {
  /** Open issues, then issues closed within `RECENTLY_CLOSED_DAYS`: what a Finding can be linked to. */
  listTickets(signal?: AbortSignal): Promise<Ticket[]>;
  /** `signal` aborts when the caller gives up, stopping the filing where it can. */
  fileFinding(finding: Finding, signal?: AbortSignal): Promise<FiledFinding>;
}

export const IssueFilerErrorCode = {
  GhUnavailable: FindingErrorCode.GhUnavailable,
  FilingFailed: FindingErrorCode.FilingFailed,
} as const;
export type IssueFilerErrorCode = (typeof IssueFilerErrorCode)[keyof typeof IssueFilerErrorCode];

export class IssueFilerError extends Error {
  readonly code: IssueFilerErrorCode;

  constructor(code: IssueFilerErrorCode, message: string) {
    super(message);
    this.name = "IssueFilerError";
    this.code = code;
  }
}

/** What `createApi` needs to serve the Finding routes; the composition root mounts it under dev auth only. */
export interface IssueFiling {
  filer: IssueFiler;
  /** Read on every filing, so a Finding names the commit the server runs at that moment. */
  revision: () => Promise<SourceRevision>;
}
