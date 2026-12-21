import { checkCatalogues, type EntryMetadata } from "@wellkin/core";
import { describe, expect, test } from "vitest";
import { trainingMessages } from "../messages.ts";
import { Laterality, LoadBasis } from "./vocabulary/exercise-terms.ts";
import { trainingMetadata } from "./messages-metadata.ts";

const entries: Readonly<Record<string, EntryMetadata | undefined>> = trainingMetadata.entries;

describe("Training's content entry metadata", () => {
  test("conforms to its catalogue", () => {
    expect(
      checkCatalogues([
        { owner: "modules.training", catalogue: trainingMessages, metadata: trainingMetadata },
      ]),
    ).toEqual([]);
  });

  test("describes every key the code builds at runtime", () => {
    const runtimeKeys = [
      ...Object.values(Laterality).map((value) => `modules.training.laterality.${value}`),
      ...Object.values(LoadBasis).map((value) => `modules.training.loadBasis.${value}`),
    ];
    expect(runtimeKeys.filter((key) => !entries[key]?.runtime?.description)).toEqual([]);
  });
});
