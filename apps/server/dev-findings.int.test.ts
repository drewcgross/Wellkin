import { createTestContext } from "@wellkin/core/testing";
import {
  coreCapabilities,
  createApi,
  createRegistry,
  type Finding,
  type IssueFiler,
  IssueFilerError,
  IssueFilerErrorCode,
  type SourceRevision,
  type Ticket,
} from "@wellkin/core/server";
import { describe, expect, test } from "vitest";

const ctx = await createTestContext();
const registry = createRegistry(coreCapabilities);

const REVISION: SourceRevision = { commitSha: "3f2c1a9e8b7d", branch: "feat/report-tab" };

const finding = {
  kind: "defect",
  title: "Weight chart overlaps the legend",
  note: "On a narrow window the legend sits on top of the last point.",
  context: {
    url: "http://localhost:5173/biometrics/measurements/weight",
    persona: { id: "0b8f8a6e-1c1e-5a39-9d3e-1f6f2b0f0004", name: "Ike Imperial" },
    viewport: { width: 390, height: 844 },
    userAgent: "Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0",
    capturedAt: "2026-12-16T09:30:00.000Z",
  },
  evidence: [
    {
      kind: "console-error",
      at: "2026-12-16T09:29:58.000Z",
      message: "TypeError: Cannot read properties of undefined (reading 'value')",
    },
    {
      kind: "failed-request",
      at: "2026-12-16T09:29:59.000Z",
      method: "GET",
      path: "/api/capabilities/list-readings?measurement=weight",
      status: 500,
      body: '{"error":"internal"}',
    },
    {
      kind: "failed-request",
      at: "2026-12-16T09:29:59.500Z",
      method: "POST",
      path: "/api/capabilities/record-readings",
      status: null,
      body: "TypeError: Failed to fetch",
    },
  ],
};

// A 1×1 PNG: the smallest screenshot the contract accepts.
const PNG =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

/** A screenshot taken where the Finding's context was stamped. */
function screenshot(fields: { png?: string; alt?: string; url?: string } = {}) {
  return {
    png: PNG,
    alt: "Screenshot of /biometrics/measurements/weight as Ike Imperial",
    url: finding.context.url,
    persona: finding.context.persona,
    ...fields,
  };
}

const TICKETS: Ticket[] = [
  { number: 135, title: "Finding: link the ticket being tested", state: "open" },
  { number: 120, title: "Weight chart", state: "closed" },
];

/** A filer that records each Finding it is asked to file and answers with `filed`. */
function recordingFiler(
  filed: Awaited<ReturnType<IssueFiler["fileFinding"]>> = {
    number: 412,
    url: "https://github.com/drewcgross/Wellkin/issues/412",
    warnings: [],
  },
) {
  const findings: Finding[] = [];
  const signals: (AbortSignal | undefined)[] = [];
  const filer: IssueFiler = {
    listTickets: async () => TICKETS,
    fileFinding: async (received, signal) => {
      findings.push(received);
      signals.push(signal);
      return filed;
    },
  };
  return { filer, findings, signals };
}

function failingFiler(error: Error): IssueFiler {
  return {
    listTickets: async () => {
      throw error;
    },
    fileFinding: async () => {
      throw error;
    },
  };
}

function api(filer?: IssueFiler) {
  return createApi({
    env: { WELLKIN_AUTH: "dev" },
    db: ctx.db,
    registry,
    dispatcher: ctx.dispatcher,
    ...(filer ? { issueFiling: { filer, revision: async () => REVISION } } : {}),
  });
}

function post(app: ReturnType<typeof api>, body: unknown) {
  return app.request("/api/dev/findings", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function getTickets(app: ReturnType<typeof api>) {
  return app.request("/api/dev/tickets");
}

describe("POST /api/dev/findings", () => {
  test("files the Finding with the server's commit and branch, and answers with the issue", async () => {
    const { filer, findings } = recordingFiler();

    const response = await post(api(filer), finding);

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      number: 412,
      url: "https://github.com/drewcgross/Wellkin/issues/412",
      warnings: [],
    });
    expect(findings).toEqual([{ ...finding, screenshots: [], revision: REVISION }]);
  });

  test("passes the screenshots to the filer in the order captured", async () => {
    const { filer, findings } = recordingFiler();
    const screenshots = [
      screenshot(),
      screenshot({
        alt: "Screenshot of /biometrics as Ike Imperial",
        url: "http://localhost:5173/biometrics",
      }),
    ];

    const response = await post(api(filer), { ...finding, screenshots });

    expect(response.status).toBe(201);
    expect(findings.map((filed) => filed.screenshots)).toEqual([screenshots]);
  });

  test("stops the filing when the client gives up", async () => {
    const { filer, signals } = recordingFiler();
    const client = new AbortController();

    const response = await api(filer).request("/api/dev/findings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(finding),
      signal: client.signal,
    });
    client.abort();

    expect(response.status).toBe(201);
    expect(signals).toHaveLength(1);
    expect(signals[0]?.aborted).toBe(true);
  });

  test("passes a linked ticket to the filer", async () => {
    const { filer, findings } = recordingFiler();

    const response = await post(api(filer), { ...finding, ticket: 120 });

    expect(response.status).toBe(201);
    expect(findings[0]?.ticket).toBe(120);
  });

  test("refuses a ticket that is not an issue number", async () => {
    const { filer, findings } = recordingFiler();

    const response = await post(api(filer), { ...finding, ticket: "#120" });

    expect(response.status).toBe(400);
    expect((await response.json()).error.message).toContain("ticket");
    expect(findings).toEqual([]);
  });

  test("ignores a revision the caller sends; the server's own wins", async () => {
    const { filer, findings } = recordingFiler();

    await post(api(filer), {
      ...finding,
      revision: { commitSha: "0000000", branch: "made-up" },
    });

    expect(findings.map((filed) => filed.revision)).toEqual([REVISION]);
  });

  test("files a Finding with no runtime evidence, when nothing went wrong", async () => {
    const { filer, findings } = recordingFiler();

    const response = await post(api(filer), { ...finding, evidence: [] });

    expect(response.status).toBe(201);
    expect(findings[0]?.evidence).toEqual([]);
  });

  test("passes the filer's warnings through", async () => {
    const { filer } = recordingFiler({
      number: 413,
      url: "https://github.com/drewcgross/Wellkin/issues/413",
      warnings: ["The issue was filed, but a screenshot failed to upload; add it by hand."],
    });

    const response = await post(api(filer), finding);

    expect(await response.json()).toMatchObject({
      warnings: ["The issue was filed, but a screenshot failed to upload; add it by hand."],
    });
  });

  test("files a Finding whose persona is unknown, because the persona list failed to load", async () => {
    const { filer, findings } = recordingFiler();

    const response = await post(api(filer), {
      ...finding,
      context: { ...finding.context, persona: null },
    });

    expect(response.status).toBe(201);
    expect(findings[0]?.context.persona).toBeNull();
  });

  test.each([
    ["an unknown kind", { ...finding, kind: "question" }, "kind"],
    ["a blank title", { ...finding, title: "   " }, "title"],
    ["a missing note", { ...finding, note: undefined }, "note"],
    ["no context", { ...finding, context: undefined }, "context"],
    [
      "a viewport with no width",
      { ...finding, context: { ...finding.context, viewport: { height: 844 } } },
      "context.viewport.width",
    ],
    [
      "a capture time that is not an instant",
      { ...finding, context: { ...finding.context, capturedAt: "yesterday" } },
      "context.capturedAt",
    ],
    ["no runtime evidence", { ...finding, evidence: undefined }, "evidence"],
    [
      "more than 20 runtime evidence entries",
      { ...finding, evidence: Array.from({ length: 21 }, () => finding.evidence[0]) },
      "evidence",
    ],
    [
      "runtime evidence of an unknown kind",
      { ...finding, evidence: [{ kind: "warning", at: "2026-12-16T09:29:58.000Z", message: "x" }] },
      "evidence[0]",
    ],
    [
      "a failed request with no method",
      { ...finding, evidence: [{ ...finding.evidence[1], method: undefined }] },
      "evidence[0].method",
    ],
    [
      "a screenshot that is not a PNG",
      { ...finding, screenshots: [screenshot({ png: "R0lGODlhAQABAAAAACw=" })] },
      "screenshots[0].png",
    ],
    [
      "a screenshot whose alt text runs over two lines",
      { ...finding, screenshots: [screenshot({ alt: "Line one\nline two" })] },
      "screenshots[0].alt",
    ],
    [
      "a screenshot that doesn't say where it was taken",
      { ...finding, screenshots: [{ png: PNG, alt: "Screenshot" }] },
      "screenshots[0].url",
    ],
    [
      "more screenshots than an issue takes",
      { ...finding, screenshots: Array.from({ length: 11 }, () => screenshot()) },
      "screenshots",
    ],
  ])("refuses %s, naming the field, and files nothing", async (_case, body, field) => {
    const { filer, findings } = recordingFiler();

    const response = await post(api(filer), body);

    expect(response.status).toBe(400);
    const { error } = await response.json();
    expect(error.code).toBe("invalid_finding");
    expect(error.message).toContain(field);
    expect(findings).toEqual([]);
  });

  test("refuses a body that is not JSON", async () => {
    const { filer, findings } = recordingFiler();

    const response = await post(api(filer), "{not json");

    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("invalid_finding");
    expect(findings).toEqual([]);
  });

  test("says gh is unavailable, with the filer's reason, when gh is missing or not logged in", async () => {
    const reason = "gh is not logged in. Run gh auth login, then try again.";
    const filer = failingFiler(new IssueFilerError(IssueFilerErrorCode.GhUnavailable, reason));

    const response = await post(api(filer), finding);

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: { code: "gh_unavailable", message: reason } });
  });

  test("says filing failed, with the filer's reason, when gh refuses the issue", async () => {
    const reason = "gh issue create failed: could not add label: 'bug' not found";
    const filer = failingFiler(new IssueFilerError(IssueFilerErrorCode.FilingFailed, reason));

    const response = await post(api(filer), finding);

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: { code: "filing_failed", message: reason } });
  });

  test("is not served when the composition root mounts no filer", async () => {
    const response = await post(api(), finding);

    expect(response.status).toBe(404);
  });
});

describe("GET /api/dev/tickets", () => {
  test("lists the tickets the filer finds, with number, title and state", async () => {
    const { filer } = recordingFiler();

    const response = await getTickets(api(filer));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(TICKETS);
  });

  test("says gh is unavailable, with the filer's reason, when it can't list tickets", async () => {
    const reason = "gh isn't logged in. Run gh auth login, then try again.";
    const filer = failingFiler(new IssueFilerError(IssueFilerErrorCode.GhUnavailable, reason));

    const response = await getTickets(api(filer));

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ error: { code: "gh_unavailable", message: reason } });
  });

  test("is not served when the composition root mounts no filer", async () => {
    const response = await getTickets(api());

    expect(response.status).toBe(404);
  });
});
