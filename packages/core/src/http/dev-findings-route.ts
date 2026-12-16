import { type Context, Hono } from "hono";
import { z } from "zod";
import {
  DEV_FINDINGS_PATH,
  DEV_TICKETS_PATH,
  FindingErrorCode,
  type FindingFailure,
  findingRequestSchema,
} from "../dev/findings-api.ts";
import { IssueFilerError, IssueFilerErrorCode, type IssueFiling } from "../dev/issue-filer.ts";

const STATUS_BY_FILER_ERROR = {
  [IssueFilerErrorCode.GhUnavailable]: 503,
  [IssueFilerErrorCode.FilingFailed]: 502,
} as const;

/**
 * The Finding routes: file a Finding, and list the tickets it can be linked to. Unauthenticated like the rest of `/api/dev`: filing runs as the
 * developer's own `gh` login, never as a persona.
 */
export function devFindingsRoutes({ filer, revision }: IssueFiling): Hono {
  const app = new Hono();
  app.get(DEV_TICKETS_PATH, async (c) => {
    try {
      return c.json(await filer.listTickets(c.req.raw.signal));
    } catch (error) {
      return filerFailure(c, error);
    }
  });
  app.post(DEV_FINDINGS_PATH, async (c) => {
    const parsed = findingRequestSchema.safeParse(await jsonBody(c));
    if (!parsed.success) {
      return failure(c, 400, FindingErrorCode.InvalidFinding, z.prettifyError(parsed.error));
    }
    try {
      // The server's revision, never the caller's: the browser can't know what the server runs.
      const finding = { ...parsed.data, revision: await revision() };
      // A client that gives up stops gh, rather than leaving it to file unseen.
      const filed = await filer.fileFinding(finding, c.req.raw.signal);
      return c.json(filed, 201);
    } catch (error) {
      return filerFailure(c, error);
    }
  });
  return app;
}

/** The filer's reason for failing, as the toolbar shows it; any other error is rethrown. */
function filerFailure(c: Context, error: unknown): Response {
  if (!(error instanceof IssueFilerError)) throw error;
  return failure(c, STATUS_BY_FILER_ERROR[error.code], error.code, error.message);
}

function failure(
  c: Context,
  status: 400 | 502 | 503,
  code: FindingErrorCode,
  message: string,
): Response {
  const body: FindingFailure = { error: { code, message } };
  return c.json(body, status);
}

async function jsonBody(c: Context): Promise<unknown> {
  try {
    return await c.req.json();
  } catch {
    return undefined;
  }
}
