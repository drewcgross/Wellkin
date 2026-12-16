import { z } from "zod";
import { DEV_API_PREFIX } from "./dev-api.ts";

// The Finding contract: a developer's observation, filed from the DEV toolbar as a GitHub issue.
// Shared by the server and dev-tools like the rest of the dev API, so it imports nothing
// server-side.

export const DEV_FINDINGS_PATH = `${DEV_API_PREFIX}/findings`;
export const DEV_TICKETS_PATH = `${DEV_API_PREFIX}/tickets`;

const issueNumber = z.int().positive();

/** An issue a Finding can be linked to: the ticket the developer was testing. */
export const ticketSchema = z.object({
  number: issueNumber,
  title: z.string(),
  state: z.enum(["open", "closed"]),
});
export type Ticket = z.infer<typeof ticketSchema>;

/**
 * How many days a closed ticket stays linkable, so a defect can be traced to work that already
 * merged.
 */
export const RECENTLY_CLOSED_DAYS = 30;

/** `GET /api/dev/tickets`: open issues, then issues closed within `RECENTLY_CLOSED_DAYS`. */
export const ticketsSchema = z.array(ticketSchema);

/** Defect becomes a `bug` issue, Enhancement an `enhancement` one. */
export const FindingKind = { Defect: "defect", Enhancement: "enhancement" } as const;
export type FindingKind = (typeof FindingKind)[keyof typeof FindingKind];

// GitHub caps an issue title at 256 characters and a body at 65,536; the note leaves room for
// the rest of the body.
const TITLE_MAX = 256;
const NOTE_MAX = 50_000;

/** The selected persona; null when none is (the persona list failed to load). */
const personaSchema = z.object({ id: z.uuid(), name: z.string().min(1) }).nullable();

/** What the browser knew when the Finding was stamped. */
export const findingContextSchema = z.object({
  url: z.url(),
  persona: personaSchema,
  /** CSS pixels. */
  viewport: z.object({ width: z.int().positive(), height: z.int().positive() }),
  userAgent: z.string().min(1),
  capturedAt: z.iso.datetime({ offset: true }),
});
export type FindingContext = z.infer<typeof findingContextSchema>;

/** How many runtime evidence entries the toolbar keeps, and a Finding may carry. */
export const RUNTIME_EVIDENCE_LIMIT = 20;
/**
 * The longest message or error body one entry keeps; the toolbar truncates to it.
 * `RUNTIME_EVIDENCE_LIMIT` full entries plus the longest note still fit GitHub's issue body.
 */
export const RUNTIME_EVIDENCE_TEXT_MAX = 500;

export const RuntimeEvidenceKind = {
  ConsoleError: "console-error",
  FailedRequest: "failed-request",
} as const;
export type RuntimeEvidenceKind = (typeof RuntimeEvidenceKind)[keyof typeof RuntimeEvidenceKind];

const evidenceText = z.string().max(RUNTIME_EVIDENCE_TEXT_MAX);

/** One thing that went wrong in the page while the DEV toolbar was mounted. */
export const runtimeEvidenceSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal(RuntimeEvidenceKind.ConsoleError),
    at: z.iso.datetime({ offset: true }),
    /** The `console.error` arguments, joined as text. */
    message: evidenceText,
  }),
  z.object({
    kind: z.literal(RuntimeEvidenceKind.FailedRequest),
    at: z.iso.datetime({ offset: true }),
    method: z.string().min(1),
    /** Path and query, without the origin. */
    path: z.string().min(1),
    /** The HTTP status; null when no response arrived (network failure or abort). */
    status: z.int().min(100).max(599).nullable(),
    /** The response body, or the fetch error when no response arrived. */
    body: evidenceText,
  }),
]);
export type RuntimeEvidence = z.infer<typeof runtimeEvidenceSchema>;

// Checked, not trimmed: a title and note reach the issue exactly as typed.
const notBlank = (max: number) => z.string().max(max).regex(/\S/, { error: "Must not be blank" });

// gh attaches at most 50 files to an issue, and GitHub takes images up to 10 MB; a handful of
// captures is plenty for one Finding.
const SCREENSHOTS_MAX = 10;
const PNG_BASE64_MAX = Math.ceil((10 * 1024 * 1024) / 3) * 4;
const ALT_MAX = 500;

/** Base64 that starts with the PNG signature. */
const PNG_BASE64 = /^iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/;

/** A capture of the tab, attached to the issue, stamped with where and as whom it was taken. */
export const findingScreenshotSchema = z.object({
  /** The PNG's bytes, base64-encoded with no `data:` prefix. */
  png: z.string().max(PNG_BASE64_MAX).regex(PNG_BASE64, { error: "Must be a base64 PNG" }),
  /** One line: it becomes the image's alt text in Markdown. */
  alt: z
    .string()
    .max(ALT_MAX)
    .regex(/^[^\r\n]*\S[^\r\n]*$/, { error: "Must be one line, not blank" }),
  url: z.url(),
  persona: personaSchema,
});
export type FindingScreenshot = z.infer<typeof findingScreenshotSchema>;

/** `POST /api/dev/findings`. */
export const findingRequestSchema = z.object({
  kind: z.enum(FindingKind),
  /** The ticket being tested; the Finding becomes its sub-issue. Absent for an old defect or a new idea. */
  ticket: issueNumber.optional(),
  title: notBlank(TITLE_MAX),
  note: notBlank(NOTE_MAX),
  /** In the order captured; none is fine, for a Finding that isn't visual. */
  screenshots: z.array(findingScreenshotSchema).max(SCREENSHOTS_MAX).default([]),
  context: findingContextSchema,
  /** Recent console errors and failed API calls, oldest first. */
  evidence: z.array(runtimeEvidenceSchema).max(RUNTIME_EVIDENCE_LIMIT),
});
export type FindingRequest = z.infer<typeof findingRequestSchema>;

/** The issue a Finding became. A warning names something filed incompletely, to fix by hand. */
export const filedFindingSchema = z.object({
  number: issueNumber,
  url: z.url(),
  warnings: z.array(z.string()),
});
export type FiledFinding = z.infer<typeof filedFindingSchema>;

export const FindingErrorCode = {
  /** The body is not a Finding. */
  InvalidFinding: "invalid_finding",
  /** `gh` is missing or not logged in; the developer can fix it and retry. */
  GhUnavailable: "gh_unavailable",
  /** `gh` ran but GitHub refused or failed the issue. */
  FilingFailed: "filing_failed",
} as const;
export type FindingErrorCode = (typeof FindingErrorCode)[keyof typeof FindingErrorCode];

/** Why a Finding wasn't filed, in words the toolbar shows as they are. */
export const findingFailureSchema = z.object({
  error: z.object({ code: z.enum(FindingErrorCode), message: z.string() }),
});
export type FindingFailure = z.infer<typeof findingFailureSchema>;
