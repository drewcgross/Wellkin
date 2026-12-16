import { existsSync } from "node:fs";
import { basename, dirname } from "node:path";
import type { Finding } from "@wellkin/core/server";
import { describe, expect, test } from "vitest";
import type { CommandResult } from "./command-runner.ts";
import {
  attachments,
  CREATED,
  clock,
  commandsOf,
  exited,
  fakeRunner,
  finding,
  PNG_ONE,
  PNG_TWO,
  readingRunner,
  viewed,
} from "./gh-issue-filer.fixtures.ts";
import { ghIssueFiler } from "./gh-issue-filer.ts";

describe("ghIssueFiler with screenshots", () => {
  const withScreenshots: Finding = {
    ...finding,
    screenshots: [
      {
        png: PNG_ONE,
        alt: "Screenshot of /biometrics/measurements/weight as Ike Imperial",
        url: finding.context.url,
        persona: finding.context.persona,
      },
      {
        png: PNG_TWO,
        alt: "Screenshot of /biometrics with no persona",
        url: "http://localhost:5173/biometrics",
        persona: null,
      },
    ],
  };

  test("attaches each screenshot with its alt text, shows it under Screenshots, and says where and as whom it was taken", async () => {
    const { run, seen } = readingRunner({ status: "exited", ...CREATED });

    const filed = await ghIssueFiler({ run, clock }).fileFinding(withScreenshots);

    expect(filed.warnings).toEqual([]);
    const [first] = seen;
    if (!first) throw new Error("gh never ran");
    const { command, files, body } = first;
    expect(attachments(command).map(({ alt }) => alt)).toEqual([
      "Screenshot of /biometrics/measurements/weight as Ike Imperial",
      "Screenshot of /biometrics with no persona",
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
        "On http://localhost:5173/biometrics/measurements/weight as Ike Imperial (`0b8f8a6e-1c1e-5a39-9d3e-1f6f2b0f0004`)",
        "",
        `![Screenshot of /biometrics with no persona](./${names[1]})`,
        "",
        "On http://localhost:5173/biometrics with no persona selected",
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

  describe("linked, when gh filed the issue but exited with an error", () => {
    const filedWithError: CommandResult = {
      status: "exited",
      exitCode: 1,
      stdout: CREATED.stdout,
      stderr: "failed to upload screenshot-1.png: HTTP 413\n",
    };
    const UPLOADED = "![Screenshot](https://github.com/user-attachments/assets/1)";
    const NOT_UPLOADED = "![Screenshot](./screenshot-1.png)";
    const UPLOAD_WARNING =
      "A screenshot failed to upload; add it to the issue by hand. gh said: failed to upload screenshot-1.png: HTTP 413";

    test("warns of the upload alone when the parent link held", async () => {
      const { run, commands } = fakeRunner(filedWithError, viewed(120, NOT_UPLOADED));

      const filed = await ghIssueFiler({ run, clock }).fileFinding({
        ...withScreenshots,
        ticket: 120,
      });

      expect(filed.number).toBe(412);
      expect(filed.warnings).toEqual([UPLOAD_WARNING]);
      // Filed once, then checked; never filed twice, and not linked again.
      expect(commandsOf(commands)).toEqual([
        ["issue", "create", "--title"],
        ["issue", "view", "412"],
      ]);
      expect(commands[1]?.args).toEqual(["issue", "view", "412", "--json", "parent,body"]);
    });

    test("links the sub-issue, without an upload warning, when only the parent failed", async () => {
      const { run, commands } = fakeRunner(filedWithError, viewed(null, UPLOADED), exited(0, ""));

      const filed = await ghIssueFiler({ run, clock }).fileFinding({
        ...withScreenshots,
        ticket: 120,
      });

      expect(filed.warnings).toEqual([]);
      expect(commandsOf(commands)).toEqual([
        ["issue", "create", "--title"],
        ["issue", "view", "412"],
        ["issue", "edit", "120"],
      ]);
    });

    test("warns of the upload and links the sub-issue when both failed", async () => {
      const { run, commands } = fakeRunner(
        filedWithError,
        viewed(null, NOT_UPLOADED),
        exited(0, ""),
      );

      const filed = await ghIssueFiler({ run, clock }).fileFinding({
        ...withScreenshots,
        ticket: 120,
      });

      expect(filed.warnings).toEqual([UPLOAD_WARNING]);
      expect(commands[2]?.args).toEqual(["issue", "edit", "120", "--add-sub-issue", "412"]);
    });

    test("warns of both, linking nothing, when the issue can't be checked", async () => {
      const { run, commands } = fakeRunner(filedWithError, exited(1, "HTTP 502\n"));

      const filed = await ghIssueFiler({ run, clock }).fileFinding({
        ...withScreenshots,
        ticket: 120,
      });

      expect(filed.number).toBe(412);
      expect(filed.warnings).toEqual([
        "gh filed it but reported an error (gh said: failed to upload screenshot-1.png: HTTP 413), and checking it failed (gh said: HTTP 502). Check its screenshots, and that it is a sub-issue of #120, by hand.",
      ]);
      expect(commands).toHaveLength(2);
    });
  });
});
