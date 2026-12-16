import { IssueFilerErrorCode } from "@wellkin/core/server";
import { describe, expect, test } from "vitest";
import {
  CREATED,
  clock,
  exited,
  fakeRunner,
  filingError,
  finding,
  listed,
} from "./gh-issue-filer.fixtures.ts";
import { ghIssueFiler } from "./gh-issue-filer.ts";

describe("ghIssueFiler", () => {
  test("files a Defect as a bug for triage and answers with the issue gh created", async () => {
    const { run, commands } = fakeRunner();

    const filed = await ghIssueFiler({ run, clock }).fileFinding(finding);

    expect(filed).toEqual({
      number: 412,
      url: "https://github.com/drewcgross/Wellkin/issues/412",
      warnings: [],
    });
    expect(commands.map(({ executable, args }) => [executable, ...args])).toEqual([
      [
        "gh",
        "issue",
        "create",
        "--title",
        "Weight chart overlaps the legend",
        "--label",
        "bug",
        "--label",
        "needs-triage",
        "--body-file",
        "-",
      ],
    ]);
  });

  test("files an Enhancement as an enhancement for triage", async () => {
    const { run, commands } = fakeRunner();

    await ghIssueFiler({ run, clock }).fileFinding({ ...finding, kind: "enhancement" });

    const args = commands[0]?.args ?? [];
    expect(args.filter((_arg, index) => args[index - 1] === "--label")).toEqual([
      "enhancement",
      "needs-triage",
    ]);
  });

  test("writes the body in the fixed layout: the note verbatim, then the context", async () => {
    const { run, commands } = fakeRunner();

    await ghIssueFiler({ run, clock }).fileFinding(finding);

    expect(commands[0]?.stdin).toBe(
      [
        "## What I saw",
        "",
        "On a narrow window the legend sits on top of the last point.",
        "",
        "Only in Chrome.",
        "",
        "## Context",
        "",
        "- URL: http://localhost:5173/biometrics/measurements/weight",
        "- Persona: Ike Imperial (`0b8f8a6e-1c1e-5a39-9d3e-1f6f2b0f0004`)",
        "- Viewport: 390 × 844",
        "- Browser: Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0",
        "- Commit: `3f2c1a9e8b7d` on `feat/report-tab`",
        "- Time: 2026-12-16T09:30:00.000Z",
        "",
        "## Runtime evidence",
        "",
        "<details>",
        "<summary>No console errors or failed API calls</summary>",
        "",
        "</details>",
        "",
      ].join("\n"),
    );
  });

  test("ends the body with the runtime evidence, collapsed, oldest first", async () => {
    const { run, commands } = fakeRunner();

    await ghIssueFiler({ run, clock }).fileFinding({
      ...finding,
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
    });

    const body = commands[0]?.stdin ?? "";
    expect(body.slice(body.indexOf("## Runtime evidence"))).toBe(
      [
        "## Runtime evidence",
        "",
        "<details>",
        "<summary>1 console error, 2 failed API calls</summary>",
        "",
        "`console.error` at 2026-12-16T09:29:58.000Z",
        "",
        "```text",
        "TypeError: Cannot read properties of undefined (reading 'value')",
        "```",
        "",
        "`GET /api/capabilities/list-readings?measurement=weight` answered 500 at 2026-12-16T09:29:59.000Z",
        "",
        "```text",
        '{"error":"internal"}',
        "```",
        "",
        "`POST /api/capabilities/record-readings` got no response at 2026-12-16T09:29:59.500Z",
        "",
        "```text",
        "TypeError: Failed to fetch",
        "```",
        "",
        "</details>",
        "",
      ].join("\n"),
    );
  });

  test("fences evidence so its own backticks can't break out of the block", async () => {
    const { run, commands } = fakeRunner();

    await ghIssueFiler({ run, clock }).fileFinding({
      ...finding,
      evidence: [
        {
          kind: "console-error",
          at: "2026-12-16T09:29:58.000Z",
          message: "Unexpected ```\n</details>",
        },
      ],
    });

    expect(commands[0]?.stdin).toContain("````text\nUnexpected ```\n</details>\n````\n");
  });

  test("says so in the context when the persona, commit or branch is unknown", async () => {
    const { run, commands } = fakeRunner();

    await ghIssueFiler({ run, clock }).fileFinding({
      ...finding,
      context: { ...finding.context, persona: null },
      revision: { commitSha: null, branch: null },
    });

    expect(commands[0]?.stdin).toContain("- Persona: none selected\n");
    expect(commands[0]?.stdin).toContain("- Commit: unknown on unknown branch\n");
  });

  test("files a Finding linked to a ticket as its sub-issue, saying so first in the body", async () => {
    const { run, commands } = fakeRunner();

    const filed = await ghIssueFiler({ run, clock }).fileFinding({ ...finding, ticket: 120 });

    expect(filed.warnings).toEqual([]);
    expect(commands).toHaveLength(1);
    expect(commands[0]?.args.slice(-2)).toEqual(["--parent", "120"]);
    expect(commands[0]?.stdin).toMatch(/^Found while testing #120\n\n## What I saw\n/);
  });

  test("links the sub-issue afterwards when gh can't create it with a parent", async () => {
    const { run, commands } = fakeRunner(
      exited(1, "unknown flag: --parent\n"),
      { status: "exited", ...CREATED },
      { status: "exited", exitCode: 0, stdout: "", stderr: "" },
    );

    const filed = await ghIssueFiler({ run, clock }).fileFinding({ ...finding, ticket: 120 });

    expect(filed).toEqual({
      number: 412,
      url: "https://github.com/drewcgross/Wellkin/issues/412",
      warnings: [],
    });
    expect(commands.map(({ args }) => args.includes("--parent"))).toEqual([true, false, false]);
    expect(commands[1]?.stdin).toMatch(/^Found while testing #120\n/);
    expect(commands[2]?.args).toEqual(["issue", "edit", "120", "--add-sub-issue", "412"]);
  });

  test("links the sub-issue afterwards, without filing twice, when gh created the issue but not the link", async () => {
    const { run, commands } = fakeRunner(
      { ...CREATED, status: "exited", exitCode: 1, stderr: "could not add sub-issue\n" },
      { status: "exited", exitCode: 0, stdout: "", stderr: "" },
    );

    const filed = await ghIssueFiler({ run, clock }).fileFinding({ ...finding, ticket: 120 });

    expect(filed.warnings).toEqual([]);
    expect(commands.map(({ args }) => args.slice(0, 2))).toEqual([
      ["issue", "create"],
      ["issue", "edit"],
    ]);
  });

  test("files the issue with a warning when the sub-issue link fails", async () => {
    const { run } = fakeRunner(
      exited(1, "unknown flag: --parent\n"),
      { status: "exited", ...CREATED },
      exited(1, "sub-issues are not enabled\n"),
    );

    const filed = await ghIssueFiler({ run, clock }).fileFinding({ ...finding, ticket: 120 });

    expect(filed.number).toBe(412);
    expect(filed.warnings).toHaveLength(1);
    expect(filed.warnings[0]).toContain("#120");
    expect(filed.warnings[0]).toContain("sub-issues are not enabled");
  });

  test("links no parent when the Finding has no ticket", async () => {
    const { run, commands } = fakeRunner();

    await ghIssueFiler({ run, clock }).fileFinding(finding);

    expect(commands[0]?.args).not.toContain("--parent");
    expect(commands[0]?.stdin).not.toContain("Found while testing");
  });

  test("gives gh a time limit", async () => {
    const { run, commands } = fakeRunner();

    await ghIssueFiler({ run, clock }).fileFinding(finding);

    expect(commands[0]?.timeoutMs).toBeGreaterThan(0);
  });

  test("stops gh when the caller gives up", async () => {
    const { run, commands } = fakeRunner(exited(1, "unknown flag: --parent\n"));
    const signal = new AbortController().signal;

    await ghIssueFiler({ run, clock }).fileFinding({ ...finding, ticket: 120 }, signal);

    expect(commands).toHaveLength(3);
    expect(commands.every((command) => command.signal === signal)).toBe(true);
  });

  test("says filing was cancelled when the caller gave up", async () => {
    const { run } = fakeRunner({ status: "cancelled" });

    const error = await filingError(ghIssueFiler({ run, clock }).fileFinding(finding));

    expect(error.code).toBe(IssueFilerErrorCode.FilingFailed);
    expect(error.message).toContain("cancelled");
  });

  test("says gh is unavailable, and how to install it, when gh is missing", async () => {
    const { run } = fakeRunner({ status: "missing" });

    const error = await filingError(ghIssueFiler({ run, clock }).fileFinding(finding));

    expect(error.code).toBe(IssueFilerErrorCode.GhUnavailable);
    expect(error.message).toContain("https://cli.github.com");
  });

  test("says gh is unavailable, and how to log in, when gh is not logged in", async () => {
    const { run } = fakeRunner(
      exited(4, "To get started with GitHub CLI, please run:  gh auth login\n"),
    );

    const error = await filingError(ghIssueFiler({ run, clock }).fileFinding(finding));

    expect(error.code).toBe(IssueFilerErrorCode.GhUnavailable);
    expect(error.message).toContain("gh auth login");
  });

  test("says filing failed, with gh's own words, when gh exits with an error", async () => {
    const { run } = fakeRunner(exited(1, "could not add label: 'needs-triage' not found\n"));

    const error = await filingError(ghIssueFiler({ run, clock }).fileFinding(finding));

    expect(error.code).toBe(IssueFilerErrorCode.FilingFailed);
    expect(error.message).toContain("could not add label: 'needs-triage' not found");
  });

  test("says filing failed when gh runs out of time", async () => {
    const { run } = fakeRunner({ status: "timed-out" });

    const error = await filingError(ghIssueFiler({ run, clock }).fileFinding(finding));

    expect(error.code).toBe(IssueFilerErrorCode.FilingFailed);
  });

  test("says filing failed when gh answers without an issue link", async () => {
    const { run } = fakeRunner({
      status: "exited",
      exitCode: 0,
      stdout: "Creating issue\n",
      stderr: "",
    });

    const error = await filingError(ghIssueFiler({ run, clock }).fileFinding(finding));

    expect(error.code).toBe(IssueFilerErrorCode.FilingFailed);
  });
});

describe("ghIssueFiler.listTickets", () => {
  test("lists open issues, then issues closed in the last 30 days", async () => {
    const { run, commands } = fakeRunner(
      listed([{ number: 135, title: "Finding: link the ticket being tested", state: "OPEN" }]),
      listed([{ number: 120, title: "Weight chart", state: "CLOSED" }]),
    );

    const tickets = await ghIssueFiler({ run, clock }).listTickets();

    expect(tickets).toEqual([
      { number: 135, title: "Finding: link the ticket being tested", state: "open" },
      { number: 120, title: "Weight chart", state: "closed" },
    ]);
    expect(commands.map(({ executable, args }) => [executable, ...args])).toEqual([
      ["gh", "issue", "list", "--state", "open", "--limit", "1000", "--json", "number,title,state"],
      [
        "gh",
        "issue",
        "list",
        "--state",
        "closed",
        "--search",
        "closed:>=2026-11-16",
        "--limit",
        "1000",
        "--json",
        "number,title,state",
      ],
    ]);
    expect(commands.every(({ timeoutMs }) => timeoutMs > 0)).toBe(true);
  });

  test("stops gh when the caller gives up", async () => {
    const { run, commands } = fakeRunner(listed([]), listed([]));
    const signal = new AbortController().signal;

    await ghIssueFiler({ run, clock }).listTickets(signal);

    expect(commands.map((command) => command.signal)).toEqual([signal, signal]);
  });

  test("says gh is unavailable when gh is not logged in", async () => {
    const { run } = fakeRunner(
      exited(4, "To get started with GitHub CLI, please run:  gh auth login\n"),
    );

    const error = await filingError(ghIssueFiler({ run, clock }).listTickets());

    expect(error.code).toBe(IssueFilerErrorCode.GhUnavailable);
  });

  test("says listing failed when gh answers with something other than issues", async () => {
    const { run } = fakeRunner({ status: "exited", exitCode: 0, stdout: "oops", stderr: "" });

    const error = await filingError(ghIssueFiler({ run, clock }).listTickets());

    expect(error.code).toBe(IssueFilerErrorCode.FilingFailed);
  });
});
