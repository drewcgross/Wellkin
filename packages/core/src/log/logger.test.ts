import { Writable } from "node:stream";
import { describe, expect, test } from "vitest";
import { createJsonLogger } from "./logger.ts";

function collect() {
  const lines: string[] = [];
  const destination = new Writable({
    write(chunk, _encoding, done) {
      lines.push(String(chunk));
      done();
    },
  });
  return { lines, destination };
}

describe("createJsonLogger", () => {
  test("writes one JSON line per event with its level, message and fields", () => {
    const { lines, destination } = collect();
    const logger = createJsonLogger(destination);

    logger.info({ capabilityId: "core.prefs.get", invocationId: "inv-1" }, "capability.invoked");
    logger.error({ outcome: "internal" }, "capability.failed");

    expect(lines.map((line) => JSON.parse(line))).toEqual([
      expect.objectContaining({
        level: "info",
        msg: "capability.invoked",
        capabilityId: "core.prefs.get",
        invocationId: "inv-1",
      }),
      expect.objectContaining({ level: "error", msg: "capability.failed", outcome: "internal" }),
    ]);
  });
});
