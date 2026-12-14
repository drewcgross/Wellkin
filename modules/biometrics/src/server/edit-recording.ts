import { CapabilityError, ErrorCode, normalizeNote } from "@wellkin/core";
import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import {
  assertRecordingVersion,
  expectedRecordingVersion,
  findOwnRecording,
  type RecordingChanges,
  recordingFrom,
  recordingId,
  recordingOutput,
  writeNextRecordingVersion,
} from "./recording.ts";
import { recordingViolations } from "./rules.ts";

/** `modules.biometrics.editRecording`. */
export const editRecording = defineCapability({
  id: "modules.biometrics.editRecording",
  kind: "command",
  description:
    "Correct when one of the user's recordings was collected and/or its note; this applies to all its readings. Fields left out keep their value. Fails with conflict if expectedVersion is not the recording's current version, with not_found if there is no such recording, and with rule_violation, naming each changed field, for a time more than 5 minutes in the future or a trimmed note longer than 500 characters.",
  input: z.strictObject({
    id: recordingId,
    takenAt: z.iso
      .datetime()
      .optional()
      .meta({ description: "ISO UTC instant its readings were collected at." }),
    note: z
      .string()
      .nullable()
      .optional()
      .meta({ description: "Up to 500 characters; trimmed. Null or empty clears it." }),
    expectedVersion: expectedRecordingVersion,
  }),
  output: recordingOutput,
  async handler(ctx, { id, takenAt, note, expectedVersion: expected }) {
    const row = await findOwnRecording(ctx, id);
    assertRecordingVersion(row, expected);
    const changes: RecordingChanges = {};
    if (takenAt !== undefined) changes.takenAt = new Date(takenAt);
    if (note !== undefined) changes.note = normalizeNote(note);
    const candidate = {
      takenAt: changes.takenAt ?? row.takenAt,
      note: changes.note === undefined ? row.note : changes.note,
    };
    // Only changed fields are checked: an unchanged field was valid when it was stored.
    const violations = recordingViolations(candidate, ctx.clock.now()).filter(
      ({ field }) => field in changes,
    );
    if (violations.length > 0) {
      throw new CapabilityError(ErrorCode.RuleViolation, "The recording breaks a rule", {
        violations,
      });
    }
    const edited = await writeNextRecordingVersion(ctx, row, changes);
    return recordingFrom(ctx, edited);
  },
});
