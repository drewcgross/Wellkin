import { expect, test } from "vitest";
import { findMigrationProblems, type MigrationFolder } from "./check-migrations.ts";

const ZERO = "00000000-0000-0000-0000-000000000000";

function folder(tags: string[], overrides: Partial<MigrationFolder> = {}): MigrationFolder {
  return {
    entries: tags.map((tag, idx) => ({ idx, tag })),
    sqlFiles: tags.map((tag) => `${tag}.sql`),
    snapshots: new Map(
      tags.map((tag, idx) => [
        tag.slice(0, 4),
        { id: `id-${idx}`, prevId: idx === 0 ? ZERO : `id-${idx - 1}` },
      ]),
    ),
    ...overrides,
  };
}

test("an unbroken chain passes", () => {
  expect(
    findMigrationProblems(folder(["0000_measurement", "0001_reading", "0002_recording"])),
  ).toEqual([]);
});

test("two branches' migrations with one number fail", () => {
  const merged = folder(["0000_measurement", "0001_check_in"], {
    sqlFiles: ["0000_measurement.sql", "0001_check_in.sql", "0001_tracking_group.sql"],
  });
  expect(findMigrationProblems(merged)).toEqual([
    "0001_tracking_group.sql is not in meta/_journal.json",
  ]);
});

test("a journal entry out of sequence fails", () => {
  expect(findMigrationProblems(folder(["0000_measurement", "0002_reading"]))).toContain(
    "journal entry 1 is tagged 0002_reading; expected 0001_<name>",
  );
});

test("a journal entry without its SQL fails", () => {
  const missing = folder(["0000_measurement", "0001_reading"], {
    sqlFiles: ["0000_measurement.sql"],
  });
  expect(findMigrationProblems(missing)).toEqual([
    "0001_reading.sql is in the journal but missing",
  ]);
});

test("a snapshot whose prevId skips a step fails", () => {
  const broken = folder(["0000_measurement", "0001_reading", "0002_recording"]);
  const snapshots = new Map(broken.snapshots);
  snapshots.set("0002", { id: "id-2", prevId: "id-0" });
  expect(findMigrationProblems({ ...broken, snapshots })).toEqual([
    "meta/0002_snapshot.json has prevId id-0; expected id-1",
  ]);
});
