// Server-only entrypoint of @wellkin/core: persistence and server-side primitives.
export type { Database, DatabaseConnection } from "./src/db/database.ts";
export { connectDatabase, migrateCore } from "./src/db/database.ts";
export { snapshotAsOf } from "./src/db/history-as-of.ts";
export type { IdGenerator } from "./src/ids/ids.ts";
export { randomIds } from "./src/ids/ids.ts";
export { uuidV5 } from "./src/ids/uuid-v5.ts";
export type { Clock } from "./src/time/clock.ts";
export { systemClock } from "./src/time/clock.ts";
export type { Transaction } from "./src/db/database.ts";
export type { Logger } from "./src/log/logger.ts";
export { createJsonLogger } from "./src/log/logger.ts";
export type { AdministratorGrant } from "./src/administrator/administrator-grant.ts";
export {
  findAdministratorGrant,
  grantAdministrator,
} from "./src/administrator/administrator-grant.ts";
export type { Decision, Standing } from "./src/capability/authorize.ts";
export { authorize } from "./src/capability/authorize.ts";
export type {
  Capability,
  CapabilityContext,
  CapabilityDefinition,
  Principal,
  Subject,
} from "./src/capability/capability.ts";
export {
  CapabilityKind,
  CapabilityScope,
  DEFAULT_BODY_LIMIT,
  defineCapability,
  PrincipalKind,
  UPLOAD_BODY_LIMIT,
} from "./src/capability/capability.ts";
export type { CursorKey } from "./src/capability/list.ts";
export {
  decodeCursor,
  encodeCursor,
  LIST_LIMIT_CAP,
  listInputFields,
  listOutput,
  pageOf,
  pageSize,
} from "./src/capability/list.ts";
export { CreateOutcome, Outcome, outcome } from "./src/capability/outcome.ts";
export {
  assertVersion,
  expectedVersionField,
  staleVersion,
} from "./src/capability/versioned.ts";
export { appCapabilities, coreCapabilities } from "./src/capability/core-capabilities.ts";
export type {
  Dispatched,
  Dispatcher,
  DispatcherDeps,
  Invocation,
} from "./src/capability/dispatcher.ts";
export { createDispatcher } from "./src/capability/dispatcher.ts";
export type { CapabilityRegistry } from "./src/capability/registry.ts";
export { createRegistry } from "./src/capability/registry.ts";
export type { ApiDeps } from "./src/http/api.ts";
export { createApi } from "./src/http/api.ts";
export type { DevUser } from "./src/dev/dev-api.ts";
export type {
  FiledFinding,
  FindingContext,
  FindingKind,
  RuntimeEvidence,
  FindingScreenshot,
  Ticket,
} from "./src/dev/findings-api.ts";
export { RECENTLY_CLOSED_DAYS } from "./src/dev/findings-api.ts";
export type {
  Finding,
  IssueFiler,
  IssueFiling,
  SourceRevision,
} from "./src/dev/issue-filer.ts";
export { IssueFilerError, IssueFilerErrorCode } from "./src/dev/issue-filer.ts";
export type { AuthEnv } from "./src/http/auth-mode.ts";
export { AuthMode, authModeFrom } from "./src/http/auth-mode.ts";
export type { HttpAppDeps } from "./src/http/http-app.ts";
export { createHttpApp, statusFor } from "./src/http/http-app.ts";
export { generateClientSource } from "./src/http/client-codegen.ts";
export {
  CAPABILITY_PREFIX,
  capabilityPath,
  capabilityRoute,
  OPENAPI_INFO,
  openApiDocument,
} from "./src/http/openapi.ts";
export type { PrincipalResolver } from "./src/http/principal.ts";
export { devPrincipalResolver } from "./src/http/principal.ts";
export type { ModuleCapabilities, ServerModule } from "./src/module/server-module.ts";
export {
  assertServerModules,
  capabilitiesOf,
  moduleCapabilities,
  serverModuleProblems,
} from "./src/module/server-module.ts";
export { migrateModules } from "./src/module/migrate-modules.ts";
export type { ContentOwner } from "./src/module/content-owners.ts";
export { contentOwners } from "./src/module/content-owners.ts";
export type {
  DeclaredMetric,
  MetricDeclaration,
  MetricName,
  MetricValuesInput,
  MetricValuesOutput,
  ScaleBounds,
  ScaleMetricDeclaration,
} from "./src/metric/metric.ts";
export {
  assertWithinMetricCap,
  METRIC_VALUES_CAP,
  MetricKind,
  metricValuesInput,
  metricValuesOutput,
  scaleUnit,
  TOO_MANY_POINTS,
  userMetricsInput,
  userMetricsOutput,
} from "./src/metric/metric.ts";
