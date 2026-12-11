// Public entrypoint of @wellkin/core. Everything under src/ is internal.
export { ruleViolationDetails } from "./src/capability/rule-violation.ts";
export type { RuleViolationDetails } from "./src/capability/rule-violation.ts";
export { checkCatalogues } from "./src/text/conformance.ts";
export type { CatalogueProblem, OwnedCatalogue } from "./src/text/conformance.ts";
export { coreCatalogue } from "./src/text/core-catalogue.ts";
export type { CoreCatalogue } from "./src/text/core-catalogue.ts";
export { createTextRenderer, createTranslator } from "./src/text/translator.ts";
export type {
  Catalogue,
  DescriptorOf,
  MessageKey,
  MessageValues,
  RenderText,
  TextDescriptor,
  TextFallback,
  TextSource,
  Translate,
  TranslatorOptions,
} from "./src/text/translator.ts";
export { LOCALE } from "./src/text/locale.ts";
export { convertQuantity } from "./src/units/convert.ts";
export type { MassUnit, Quantity } from "./src/units/convert.ts";
export type { CapabilityFailure, Result } from "./src/capability/result.ts";
export { CapabilityError, ErrorCode } from "./src/capability/result.ts";
