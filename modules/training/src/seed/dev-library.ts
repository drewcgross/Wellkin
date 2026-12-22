import { uuidV5 } from "@wellkin/core/server";

// Fixed ids for the dev seed's own Training rows, such as a persona's private exercises. The
// system library comes from the baseline catalogue, imported on migrate.

const DEV_NAMESPACE = "5a0f0d5e-6f4e-4e8b-9a39-5f5b2b0e7c11";
/** A dev seed item's fixed id, the same in every dev database. */
export const devExerciseId = (key: string) => uuidV5(`dev-seed:${key}`, DEV_NAMESPACE);
