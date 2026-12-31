// Public entrypoint of @wellkin/core. Everything under src/ is internal.
export { ruleViolationDetails } from "./src/capability/rule-violation.ts";
export type { RuleViolationDetails } from "./src/capability/rule-violation.ts";
// The browser shrinks an upload to fit it.
export { UPLOAD_BODY_LIMIT } from "./src/capability/capability.ts";
export { checkCatalogues } from "./src/text/conformance.ts";
export type { CatalogueProblem, OwnedCatalogue } from "./src/text/conformance.ts";
export {
  DialogPart,
  NotificationKind,
  Presentation,
  presentationOf,
} from "./src/text/content-metadata.ts";
export type {
  ContentMetadata,
  EntryMetadata,
  ParameterMetadata,
  PresentationType,
} from "./src/text/content-metadata.ts";
export { coreCatalogue } from "./src/text/core-catalogue.ts";
export type { CoreCatalogue } from "./src/text/core-catalogue.ts";
export { coreMetadata } from "./src/text/core-metadata.ts";
export { replaceOwnerWording } from "./src/text/owner-wording.ts";
export type { Wording } from "./src/text/owner-wording.ts";
export { parametersOf } from "./src/text/parameters.ts";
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
export { fixedClock, systemClock } from "./src/time/clock.ts";
export { newEntityId } from "./src/ids/entity-id.ts";
export { seededRandom, seededUuidV7 } from "./src/ids/seeded.ts";
export type { Clock } from "./src/time/clock.ts";
export { instantAt, plainDateIn, plainTimeIn } from "./src/time/zoned.ts";
export {
  DateFormat,
  formatDate,
  formatDateAsOf,
  formatDateRange,
  formatDateRangeAsOf,
  formatShortDate,
  formatTime,
  TimeFormat,
  Weekday,
} from "./src/time/date-time-format.ts";
export type { DateDisplay, DateTimeDisplay, TimeDisplay } from "./src/time/date-time-format.ts";
export {
  CHART_RANGES,
  ChartRange,
  DEFAULT_CHART_RANGE,
  rangeWindow,
  SPARKLINE_DAYS,
  showsTrend,
  sparklineWindow,
} from "./src/chart/range.ts";
export {
  convertDifference,
  convertible,
  convertQuantity,
  dimensionOf,
  isUnit,
} from "./src/units/convert.ts";
export { isScaleUnit, scaleBoundsOf, scaleUnit } from "./src/units/scale.ts";
export { readNumber } from "./src/units/typed-number.ts";
export { isWholeUnit, ValueRule, valueViolation } from "./src/units/value-check.ts";
export type { ScaleBounds, ScaleUnit, ValueUnit } from "./src/units/scale.ts";
export {
  displayUnit,
  formatQuantity,
  quantityParts,
  roundToStep,
  unitSymbol,
} from "./src/units/format.ts";
export { quantityDisplay } from "./src/units/display.ts";
export { formatClockDuration, parseClockDuration } from "./src/units/clock.ts";
export { CANONICAL_PACE_UNIT, PaceBasis, paceDisplay } from "./src/units/pace.ts";
export type {
  Pace,
  PaceDisplay,
  PaceDistance,
  PaceRange,
  PaceValue,
} from "./src/units/pace.ts";
export { NOTE_MAX_LENGTH, normalizeNote, noteFits } from "./src/note/note.ts";
export { userText } from "./src/user-text/user-text.ts";
export type { UserTextOptions } from "./src/user-text/user-text.ts";
// Pure schemas of the metric projection, so a consumer's code that also runs in seeds and
// stories can parse nested reads without the server entrypoint.
export { metricOutput } from "./src/metric/list-metrics.ts";
export type { MetricOutput } from "./src/metric/list-metrics.ts";
export { metricValuesOutput } from "./src/metric/metric.ts";
export type { MetricValuesInput, MetricValuesOutput } from "./src/metric/metric.ts";
export type { DisplaySpec, QuantityDisplay } from "./src/units/display.ts";
export type { DefaultDisplayUnitOf } from "./src/units/format.ts";
export { UnitSystem } from "./src/user/user.ts";
export type { MassUnit, Quantity } from "./src/units/convert.ts";
export type { CapabilityFailure, Result } from "./src/capability/result.ts";
export { CapabilityError, ErrorCode } from "./src/capability/result.ts";
export { DEV_USER_HEADER, TracingHeader } from "./src/http/headers.ts";
export type {
  CapabilityClient,
  CapabilityClientOptions,
  CapabilityRoutes,
  CapabilityTypes,
  InvokeOptions,
} from "./src/client/capability-client.ts";
export { createCapabilityClient, DEV_USER_STORAGE_KEY } from "./src/client/capability-client.ts";
export { assertModuleIds, ModuleKind, moduleSchema, ownerOf } from "./src/module/module-ids.ts";
export type { ModuleIdentity } from "./src/module/module-ids.ts";
export { CORE_OWNER, ownerPagesPath, pageOwnerOf } from "./src/module/page-owner.ts";
export { Dimension, UNITS_BY_DIMENSION } from "./src/units/dimension.ts";
export type { Unit, UnitOf } from "./src/units/dimension.ts";
