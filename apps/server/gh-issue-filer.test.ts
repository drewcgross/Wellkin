import { existsSync, readFileSync } from "node:fs";
import { basename, dirname } from "node:path";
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
  evidence: [],
  screenshots: [],
  revision: { commitSha: "3f2c1a9e8b7d", branch: "feat/report-tab" },
};

const clock: Clock = { now: () => new Date("2026-12-16T09:30:00.000Z") };

// Two different 1×1 PNGs, so each file can be told apart from the other.
const PNG_ONE =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const PNG_TWO =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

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

/** The `--attach` values gh was given, split into the file and its alt text. */
function attachments(command: Command | undefined) {
  const args = command?.args ?? [];
  return args
    .filter((_arg, index) => args[index - 1] === "--attach")
    .map((value) => {
      const [file = "", alt] = value.split("#");
      return { file, alt };
    });
}

/** Records each command with the screenshot files as gh would read them, then answers. */
function readingRunner(result: CommandResult | Error) {
  const seen: { command: Command; files: Buffer[]; body: string }[] = [];
  const run: CommandRunner = async (command) => {
    const files = attachments(command).map(({ file }) => readFileSync(file));
    const bodyFile = command.args[command.args.indexOf("--body-file") + 1] ?? "";
    seen.push({ command, files, body: readFileSync(bodyFile, "utf8") });
    if (result instanceof Error) throw result;
    return result;
  };
  return { run, seen };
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

  describe("with screenshots", () => {
    const withScreenshots: Finding = {
      ...finding,
      screenshots: [
        { png: PNG_ONE, alt: "Screenshot of /biometrics/measurements/weight as Ike Imperial" },
        { png: PNG_TWO, alt: "Screenshot of /biometrics as Ike Imperial" },
      ],
    };

    test("attaches each screenshot with its alt text and shows it under Screenshots", async () => {
      const { run, seen } = readingRunner({ status: "exited", ...CREATED });

      const filed = await ghIssueFiler({ run, clock }).fileFinding(withScreenshots);

      expect(filed.warnings).toEqual([]);
      const [first] = seen;
      if (!first) throw new Error("gh never ran");
      const { command, files, body } = first;
      expect(attachments(command).map(({ alt }) => alt)).toEqual([
        "Screenshot of /biometrics/measurements/weight as Ike Imperial",
        "Screenshot of /biometrics as Ike Imperial",
      ]);
      expect(files).toEqual([Buffer.from(PNG_ONE, "base64"), Buffer.from(PNG_TWO, "base64")]);
      // The body references each file beside it, so gh puts the upload there, not at the end.
      const names = attachments(command).map(({ file }) => basename(file));
      expect(attachments(command).map(({ file }) => dirname(file))).toEqual(
        Array(2).fill(dirname(command.args[command.args.indexOf("--body-file") + 1] ?? "")),
      );
      expect(body).toContain(
        [
          "Only in Chrome.",
          "",
          "## Screenshots",
          "",
          `![Screenshot of /biometrics/measurements/weight as Ike Imperial](./${names[0]})`,
          "",
          `![Screenshot of /biometrics as Ike Imperial](./${names[1]})`,
          "",
          "## Context",
        ].join("\n"),
      );
    });

    test("keeps a body free of a Screenshots section when there are none", async () => {
      const { run, commands } = fakeRunner();

      await ghIssueFiler({ run, clock }).fileFinding(finding);

      expect(commands[0]?.stdin).not.toContain("## Screenshots");
      expect(commands[0]?.args).not.toContain("--attach");
    });

    test("removes the screenshot files once gh has filed the issue", async () => {
      const { run, seen } = readingRunner({ status: "exited", ...CREATED });

      await ghIssueFiler({ run, clock }).fileFinding(withScreenshots);

      const written = attachments(seen[0]?.command).map(({ file }) => file);
      expect(written).toHaveLength(2);
      expect(written.filter((file) => existsSync(dirname(file)))).toEqual([]);
    });

    test.each<[string, CommandResult | Error]>([
      ["gh exits with an error", exited(1, "HTTP 502\n")],
      ["gh is missing", { status: "missing" }],
      ["running gh throws", new Error("spawn EPERM")],
    ])("removes the screenshot files when %s", async (_case, result) => {
      const { run, seen } = readingRunner(result);

      await ghIssueFiler({ run, clock })
        .fileFinding(withScreenshots)
        .catch(() => undefined);

      const written = attachments(seen[0]?.command).map(({ file }) => file);
      expect(written).toHaveLength(2);
      expect(written.filter((file) => existsSync(dirname(file)))).toEqual([]);
    });

    test("files the issue with a warning when a screenshot fails to upload", async () => {
      const { run } = readingRunner({
        status: "exited",
        exitCode: 1,
        stdout: CREATED.stdout,
        stderr: "failed to upload screenshot-2.png: HTTP 413\n",
      });

      const filed = await ghIssueFiler({ run, clock }).fileFinding(withScreenshots);

      expect(filed.number).toBe(412);
      expect(filed.url).toBe("https://github.com/drewcgross/Wellkin/issues/412");
      expect(filed.warnings).toEqual([
        "A screenshot failed to upload; add it to the issue by hand. gh said: failed to upload screenshot-2.png: HTTP 413",
      ]);
    });

    test("files a linked issue with a warning when a screenshot fails to upload", async () => {
      const uploadFailed: CommandResult = {
        status: "exited",
        exitCode: 1,
        stdout: CREATED.stdout,
        stderr: "failed to upload screenshot-1.png: HTTP 413\n",
      };
      const { run, commands } = fakeRunner(uploadFailed);

      const filed = await ghIssueFiler({ run, clock }).fileFinding({
        ...withScreenshots,
        ticket: 120,
      });

      expect(filed.number).toBe(412);
      expect(filed.warnings).toEqual([
        "A screenshot failed to upload; add it to the issue by hand. gh said: failed to upload screenshot-1.png: HTTP 413",
      ]);
      // Filed once, then the link checked; never filed twice.
      expect(commands.map(({ args }) => args.slice(0, 2))).toEqual([
        ["issue", "create"],
        ["issue", "edit"],
      ]);
    });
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
