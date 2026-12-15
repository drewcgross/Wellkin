import { expect, test } from "vitest";
import { checkCatalogues, coreCatalogue, coreMetadata, createTranslator } from "../../index.ts";

test("the core catalogue conforms to the UI text rules", () => {
  expect(checkCatalogues([{ owner: "core", catalogue: coreCatalogue }])).toEqual([]);
});

test("core's metadata is strict and conforms to its catalogue", () => {
  expect(coreMetadata.strict).toBe(true);
  expect(
    checkCatalogues([{ owner: "core", catalogue: coreCatalogue, metadata: coreMetadata }]),
  ).toEqual([]);
});

test("core text renders through the translator", () => {
  const t = createTranslator({ bundled: coreCatalogue });
  expect(t("core.actions.dismiss")).toBe("Dismiss");
});
