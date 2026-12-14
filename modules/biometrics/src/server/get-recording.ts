import { defineCapability } from "@wellkin/core/server";
import { z } from "zod";
import { findOwnRecording, recordingFrom, recordingId, recordingOutput } from "./recording.ts";

/** `modules.biometrics.getRecording`. */
export const getRecording = defineCapability({
  id: "modules.biometrics.getRecording",
  kind: "query",
  description:
    "Get one of the user's recordings by id, with its time, note and live readings (values in their definitions' canonical units), and the versions to pass back as `expectedVersion` when correcting it or its readings. Fails with not_found if there is no such recording or it was deleted.",
  input: z.strictObject({ id: recordingId }),
  output: recordingOutput,
  async handler(ctx, { id }) {
    return recordingFrom(ctx, await findOwnRecording(ctx, id));
  },
});
