import {
  type Clock,
  type Finding,
  IssueFilerError,
  IssueFilerErrorCode,
} from "@wellkin/core/server";
import { describe, expect, test } from "vitest";
import type { Command, CommandResult, CommandRunner } from "./command-runner.ts";
import { ghIssueFiler } from "./gh-issue-filer.ts";

const finding: Finding = {
  kind: "defect",
  title: "Weight chart overlaps the legend",
  note: "On a narrow window the legend sits on top of the last point.\n\nOnly in Chrome.",
  context: {
    url: "http://localhost:5173/biometrics/measurements/weight",
    persona: { id: "0b8f8a6e-1c1e-5a39-9d3e-1f6f2b0f0004", name: "Ike Imperial" },
    viewport: { width: 390, height: 844 },
    userAgent: "Mozilla/5.0 (X11; Linux x86_64) Chrome/140.0",
    capturedAt: "2026-12-16T09:30:00.000Z",
  },
  revision: { commitSha: "3f2c1a9e8b7d", branch: "feat/report-tab" },
};

const clock: Clock = { now: () => new Date("2026-12-16T09:30:00.000Z") };

const CREATED = {
  exitCode: 0,
  stdout: "https://github.com/drewcgross/Wellkin/issues/412\n",
  stderr: "",
};

/** Records each command and answers with the next result, or `CREATED` once they run out. */
function fakeRunner(...results: CommandResult[]) {
  const commands: Command[] = [];
  const run: CommandRunner = async (command) => {
    commands.push(command);
    return results.shift() ?? { status: "exited", ...CREATED };
  };
  return { run, commands };
}

function exited(exitCode: number, stderr: string): CommandResult {
  return { status: "exited", exitCode, stdout: "", stderr };
}

function listed(issues: { number: number; title: string; state: string }[]): CommandResult {
  return { status: "exited", exitCode: 0, stdout: JSON.stringify(issues), stderr: "" };
}

async function filingError(promise: Promise<unknown>): Promise<IssueFilerError> {
  const error = await promise.then(
    () => undefined,
    (thrown: unknown) => thrown,
  );
  if (!(error instanceof IssueFilerError))
    throw new Error(`expected an IssueFilerError, got ${String(error)}`);
  return error;
}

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
      ].join("\n"),
    );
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
