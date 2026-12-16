import { useMutation, useQuery } from "@tanstack/react-query";
import {
  DEV_FINDINGS_PATH,
  DEV_TICKETS_PATH,
  type FiledFinding,
  type FindingContext,
  FindingKind,
  type FindingRequest,
  type FindingScreenshot,
  filedFindingSchema,
  type RuntimeEvidence,
  findingFailureSchema,
  type Ticket,
  ticketsSchema,
} from "@wellkin/core/dev";
import { useClock } from "@wellkin/core/web";
import { type FormEvent, useId, useRef, useState } from "react";
import { captureTab, isCaptureCancelled } from "./capture-tab.ts";

// Longer than the server's own limit on gh, so the server's reason arrives before this gives up.
const FILING_TIMEOUT_MS = 90_000;

type Persona = FindingContext["persona"];

/** A capture in the draft; the id keys its thumbnail. */
interface Screenshot extends FindingScreenshot {
  id: string;
}

interface Draft {
  kind: FindingKind;
  title: string;
  note: string;
  /** The ticket being tested, by number; null files the Finding unlinked. */
  ticket: number | null;
  screenshots: Screenshot[];
  /** Stamped at the first capture, so it describes what it shows; else at submit. */
  context: FindingContext | null;
}

const EMPTY_DRAFT: Draft = {
  kind: FindingKind.Defect,
  title: "",
  note: "",
  ticket: null,
  screenshots: [],
  context: null,
};

const KIND_LABELS: Record<FindingKind, string> = {
  [FindingKind.Defect]: "Defect",
  [FindingKind.Enhancement]: "Enhancement",
};

/** What the browser shows right now, stamped onto a Finding. */
function stampContext(persona: Persona, now: Date): FindingContext {
  return {
    url: window.location.href,
    persona,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    userAgent: navigator.userAgent,
    capturedAt: now.toISOString(),
  };
}

/** Names where and as whom a screenshot was taken, for its alt text. */
function altText({ url, persona }: FindingContext): string {
  const where = `Screenshot of ${new URL(url).pathname}`;
  return persona ? `${where} as ${persona.name}` : where;
}

/** Why a dev route failed: the server's own reason, or a hint that the route isn't served. */
async function failureReason(response: Response, path: string): Promise<string> {
  const failure = findingFailureSchema.safeParse(await response.json().catch(() => undefined));
  return failure.success
    ? failure.data.error.message
    : `${path} answered ${response.status}. Is the server running with WELLKIN_AUTH=dev?`;
}

async function fetchTickets(signal: AbortSignal): Promise<Ticket[]> {
  const response = await fetch(DEV_TICKETS_PATH, { signal });
  if (!response.ok) throw new Error(await failureReason(response, DEV_TICKETS_PATH));
  return ticketsSchema.parse(await response.json());
}

/** Whether a ticket matches the search, by number (with or without `#`) or by words in its title. */
function matches(ticket: Ticket, search: string): boolean {
  const query = search.trim().toLowerCase();
  if (query === "") return true;
  return (
    `#${ticket.number}`.includes(query) ||
    String(ticket.number).includes(query) ||
    ticket.title.toLowerCase().includes(query)
  );
}

function ticketLabel(ticket: Ticket): string {
  return `#${ticket.number} ${ticket.title}${ticket.state === "closed" ? " (closed)" : ""}`;
}

/** Files the Finding, failing with the reason the server gave, or why there was none. */
async function fileFinding(request: FindingRequest): Promise<FiledFinding> {
  const response = await fetch(DEV_FINDINGS_PATH, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(request),
    signal: AbortSignal.timeout(FILING_TIMEOUT_MS),
  });
  if (response.ok) return filedFindingSchema.parse(await response.json());
  throw new Error(await failureReason(response, DEV_FINDINGS_PATH));
}

export interface ReportTabProps {
  /** The selected persona, named in the Finding so it can be reproduced as the same user. */
  persona: Persona;
  /** The console errors and failed API calls recorded so far, sent with the Finding. */
  readEvidence: () => RuntimeEvidence[];
  /** Runs a capture with the toolbar out of sight. */
  hideToolbarWhile: <T>(work: () => Promise<T>) => Promise<T>;
  /** Whether the tab is on screen; tickets load once it is. */
  shown: boolean;
}

/**
 * Files a Finding: a Defect or Enhancement, with a title and note as typed. The draft survives
 * any failure; nothing here touches the persona or the route.
 */
export function ReportTab({ persona, readEvidence, shown, hideToolbarWhile }: ReportTabProps) {
  const clock = useClock();
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [search, setSearch] = useState("");
  // Fetched afresh each time the tab opens, so a ticket filed meanwhile shows up.
  const tickets = useQuery({
    queryKey: ["dev", "tickets"],
    queryFn: ({ signal }) => fetchTickets(signal),
    enabled: shown,
    staleTime: 0,
  });
  const filing = useMutation({ mutationFn: fileFinding });
  const capture = useMutation({
    mutationFn: async () => {
      const context = stampContext(persona, clock.now());
      const png = await hideToolbarWhile(captureTab);
      return { context, png };
    },
    onSuccess: ({ context, png }) =>
      setDraft((current) => ({
        ...current,
        context: current.context ?? context,
        screenshots: [
          ...current.screenshots,
          {
            id: crypto.randomUUID(),
            png,
            alt: altText(context),
            url: context.url,
            persona: context.persona,
          },
        ],
      })),
  });
  const titleRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const noteId = useId();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { kind, title, note, ticket, screenshots, context } = draft;
    filing.mutate({
      kind,
      title,
      note,
      ...(ticket === null ? {} : { ticket }),
      screenshots: screenshots.map(({ id: _id, ...screenshot }) => screenshot),
      context: context ?? stampContext(persona, clock.now()),
      evidence: readEvidence(),
    });
  }

  function removeScreenshot(id: string) {
    setDraft((current) => {
      const screenshots = current.screenshots.filter((screenshot) => screenshot.id !== id);
      // With no screenshot left, nothing ties the Finding to the moment of capture.
      return { ...current, screenshots, context: screenshots.length > 0 ? current.context : null };
    });
  }

  function reportAnother() {
    filing.reset();
    capture.reset();
    setDraft(EMPTY_DRAFT);
    setSearch("");
    // The form mounts again on this render; focus its first field once it has.
    requestAnimationFrame(() => titleRef.current?.focus());
  }

  if (filing.isSuccess) {
    return (
      <div className="text-text flex flex-col gap-2 p-2">
        <p role="status">Filed as issue #{filing.data.number}.</p>
        {filing.data.warnings.length > 0 && (
          <ul className="text-warning list-disc pl-4">
            {filing.data.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <a
            href={filing.data.url}
            target="_blank"
            rel="noreferrer"
            className="text-primary underline"
          >
            Open issue
          </a>
          <button type="button" onClick={reportAnother} className="text-primary underline">
            Report another
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="text-text flex flex-col gap-2 p-2">
      <fieldset className="flex gap-4">
        <legend className="mb-1 font-bold">Kind</legend>
        {Object.values(FindingKind).map((kind) => (
          <label key={kind} className="flex items-center gap-1">
            <input
              type="radio"
              name="kind"
              value={kind}
              checked={draft.kind === kind}
              onChange={() => setDraft({ ...draft, kind })}
            />
            {KIND_LABELS[kind]}
          </label>
        ))}
      </fieldset>
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 font-bold">Ticket being tested</legend>
        <input
          type="search"
          aria-label="Search tickets"
          placeholder="Number or title"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="border-border bg-surface rounded-md border p-1"
        />
        <div className="flex max-h-40 flex-col gap-1 overflow-y-auto">
          <label className="flex items-center gap-1">
            <input
              type="radio"
              name="ticket"
              value=""
              checked={draft.ticket === null}
              onChange={() => setDraft({ ...draft, ticket: null })}
            />
            No ticket
          </label>
          {tickets.data
            // The chosen ticket stays in view whatever the search, so the choice is never hidden.
            ?.filter((ticket) => ticket.number === draft.ticket || matches(ticket, search))
            .map((ticket) => (
              <label key={ticket.number} className="flex items-center gap-1">
                <input
                  type="radio"
                  name="ticket"
                  value={ticket.number}
                  checked={draft.ticket === ticket.number}
                  onChange={() => setDraft({ ...draft, ticket: ticket.number })}
                />
                {ticketLabel(ticket)}
              </label>
            ))}
        </div>
        {tickets.isPending && shown && <p>Loading tickets…</p>}
        {tickets.isError && (
          <p className="text-error">Couldn't load tickets: {tickets.error.message}</p>
        )}
      </fieldset>
      <label htmlFor={titleId} className="font-bold">
        Title
      </label>
      <input
        ref={titleRef}
        id={titleId}
        required
        value={draft.title}
        onChange={(event) => setDraft({ ...draft, title: event.target.value })}
        className="border-border bg-surface rounded-md border p-1"
      />
      <label htmlFor={noteId} className="font-bold">
        What you saw
      </label>
      <textarea
        id={noteId}
        required
        rows={5}
        value={draft.note}
        onChange={(event) => setDraft({ ...draft, note: event.target.value })}
        className="border-border bg-surface rounded-md border p-1"
      />
      <button
        type="button"
        disabled={capture.isPending}
        onClick={() => capture.mutate()}
        className="border-border text-text self-start rounded-md border px-3 py-1"
      >
        Capture screenshot
      </button>
      {draft.screenshots.length > 0 && (
        <ul aria-label="Screenshots" className="flex flex-wrap gap-2">
          {draft.screenshots.map((screenshot, index) => (
            <li key={screenshot.id} className="relative">
              <img
                src={`data:image/png;base64,${screenshot.png}`}
                alt={screenshot.alt}
                className="border-border h-16 rounded-md border"
              />
              <button
                type="button"
                // Icon-only, so its name says which screenshot it removes.
                aria-label={`Remove screenshot ${index + 1}`}
                onClick={() => removeScreenshot(screenshot.id)}
                className="bg-surface text-text border-border absolute -top-2 -right-2 rounded-full border px-1"
              >
                <span aria-hidden>×</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {capture.isError && !isCaptureCancelled(capture.error) && (
        <p role="alert" className="text-error">
          {capture.error.message}
        </p>
      )}
      {filing.isError && (
        <p role="alert" className="text-error">
          {filing.error.message}
        </p>
      )}
      <button
        type="submit"
        disabled={filing.isPending}
        className="border-warning bg-warning-subtle text-warning self-end rounded-md border-2 border-dashed px-3 py-1 font-bold"
      >
        {filing.isPending ? "Filing…" : "File issue"}
      </button>
    </form>
  );
}
