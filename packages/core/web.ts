// Public entrypoint of @wellkin/core/web: shared UI primitives for the SPA and module /web
// packages. Everything under src/ is internal.
export { ActionMenu } from "./src/web/action-menu/action-menu.tsx";
export type { ActionMenuItem, ActionMenuProps } from "./src/web/action-menu/action-menu.tsx";
export {
  AdministrationActions,
  useAdministrationActions,
} from "./src/web/administration-menu/administration-actions.tsx";
export { AdministrationMenu } from "./src/web/administration-menu/administration-menu.tsx";
export type {
  AdministrationMenuItem,
  AdministrationMenuProps,
} from "./src/web/administration-menu/administration-menu.tsx";
export { AddAction, AddActionLink } from "./src/web/add-action/add-action.tsx";
export type { AddActionLinkProps, AddActionProps } from "./src/web/add-action/add-action.tsx";
export { Breadcrumb } from "./src/web/breadcrumb/breadcrumb.tsx";
export type { BreadcrumbProps, Crumb } from "./src/web/breadcrumb/breadcrumb.tsx";
export { Button } from "./src/web/button/button.tsx";
export type { ButtonProps } from "./src/web/button/button.tsx";
export { ButtonLink } from "./src/web/button/button-link.tsx";
export type { ButtonLinkProps } from "./src/web/button/button-link.tsx";
export { ClockProvider, useClock, useDateAsOf } from "./src/web/clock/clock.tsx";
export { ConfirmDialog } from "./src/web/confirm-dialog/confirm-dialog.tsx";
export type { ConfirmDialogProps } from "./src/web/confirm-dialog/confirm-dialog.tsx";
export { ContextualPanel } from "./src/web/contextual-panel/contextual-panel.tsx";
export type { ContextualPanelProps } from "./src/web/contextual-panel/contextual-panel.tsx";
export { Dialog } from "./src/web/dialog/dialog.tsx";
export type { DialogProps } from "./src/web/dialog/dialog.tsx";
export {
  fieldErrorsFromFailure,
  fieldErrorsFromIssues,
} from "./src/web/field-errors/field-errors.ts";
export type {
  FieldErrorMessages,
  FieldErrors,
  FieldIssue,
} from "./src/web/field-errors/field-errors.ts";
export { DashboardCardEmpty, DashboardCardFrame } from "./src/web/dashboard/dashboard-card.tsx";
export {
  DashboardCardRow,
  type DashboardCardRowProps,
  DashboardCardRows,
} from "./src/web/dashboard/dashboard-card-rows.tsx";
export {
  Dashboard,
  DashboardCards,
  DashboardSection,
} from "./src/web/dashboard/dashboard-layout.tsx";
export type {
  DashboardCardsProps,
  DashboardSectionProps,
} from "./src/web/dashboard/dashboard-layout.tsx";
export {
  FocusedTask,
  useLeaveTask,
  useStartTaskHere,
  useTaskOrigin,
} from "./src/web/focused-task/focused-task.tsx";
export type { FocusedTaskBack, FocusedTaskProps } from "./src/web/focused-task/focused-task.tsx";
export {
  FocusedTaskProvider,
  useDeclareFocusedTask,
  useFocusedTaskOpen,
} from "./src/web/focused-task/focused-task-context.tsx";
export { Identifier } from "./src/web/identifier/identifier.tsx";
export type { IdentifierProps } from "./src/web/identifier/identifier.tsx";
export { ItemRow, ItemTable, NarrowPlace } from "./src/web/item-table/item-table.tsx";
export type {
  ItemRowProps,
  ItemTableColumn,
  ItemTableProps,
} from "./src/web/item-table/item-table.tsx";
export { ListDetailLayout } from "./src/web/list-detail/list-detail-layout.tsx";
export type { ListDetailLayoutProps } from "./src/web/list-detail/list-detail-layout.tsx";
export type { DashboardCardFrameProps } from "./src/web/dashboard/dashboard-card.tsx";
export { useBlurAfterClick } from "./src/web/blur-after-click/use-blur-after-click.ts";
export { FieldFlag, FieldLook } from "./src/web/form-field/field-look.ts";
export type { FieldMessages } from "./src/web/form-field/field-message.tsx";
export { FormField, UnitPosition } from "./src/web/form-field/form-field.tsx";
export { FieldLine, MessagesUnder } from "./src/web/form-field/field-line.tsx";
export type { FormFieldProps } from "./src/web/form-field/form-field.tsx";
export { TextAreaField } from "./src/web/form-field/text-area-field.tsx";
export type { TextAreaFieldProps } from "./src/web/form-field/text-area-field.tsx";
export { formatPace, spokenPace } from "./src/web/time-field/pace.ts";
export { PaceField } from "./src/web/time-field/pace-field.tsx";
export type { PaceFieldProps } from "./src/web/time-field/pace-field.tsx";
export { spokenTime } from "./src/web/time-field/spoken-time.ts";
export {
  formatTime,
  isTimeRange,
  parseTime,
  sameTime,
  seconds,
  stepTime,
  TIME_STEP,
  TimeKind,
  wholeSeconds,
} from "./src/web/time-field/time.ts";
export type { Duration, TimeEntry, TimeRange, TimeValue } from "./src/web/time-field/time.ts";
export { TimeField } from "./src/web/time-field/time-field.tsx";
export type { TimeFieldProps, TimeSteps } from "./src/web/time-field/time-field.tsx";
export {
  Availability,
  ModuleAvailability,
  useModuleAvailabilities,
} from "./src/web/module-availability/module-availability.tsx";
export type { ModuleAvailabilities } from "./src/web/module-availability/module-availability.tsx";
export { ModuleHeader } from "./src/web/module-header/module-header.tsx";
export type { ModuleHeaderProps } from "./src/web/module-header/module-header.tsx";
export { ModuleTabs } from "./src/web/module-tabs/module-tabs.tsx";
export type { ModuleTab, ModuleTabsProps } from "./src/web/module-tabs/module-tabs.tsx";
export { PillToggle } from "./src/web/pill-toggle/pill-toggle.tsx";
export type { PillOption, PillToggleProps } from "./src/web/pill-toggle/pill-toggle.tsx";
export { DelayedSpinner, PageLoad } from "./src/web/page-load/page-load.tsx";
export type { PageLoadProps, PageQuery } from "./src/web/page-load/page-load.tsx";
export { PageHeader } from "./src/web/page-header/page-header.tsx";
export type { PageHeaderProps } from "./src/web/page-header/page-header.tsx";
export { SaveBar, saveFailure } from "./src/web/save-bar/save-bar.tsx";
export type { SaveBarProps, SaveBarUndo, SaveFailure } from "./src/web/save-bar/save-bar.tsx";
export { Select } from "./src/web/select/select.tsx";
export type { SelectProps } from "./src/web/select/select.tsx";
export { ControlWidth } from "./src/web/form-field/control-width.ts";
export { Field, FieldGrid, FieldRow } from "./src/web/settings/field-layout.tsx";
export type { FieldControl, FieldProps } from "./src/web/settings/field-layout.tsx";
export { SettingsLayout } from "./src/web/settings/settings-layout.tsx";
export type { SettingsLayoutProps, SettingsPageLink } from "./src/web/settings/settings-layout.tsx";
export {
  SettingsCard,
  SettingsBlock,
  SettingsChoiceSection,
  SettingsPage,
  SettingsSection,
} from "./src/web/settings/settings-page.tsx";
export type { SettingsPageProps, SettingsSectionProps } from "./src/web/settings/settings-page.tsx";
export {
  LEAVE_ON_PURPOSE,
  UnsavedChangesGuard,
} from "./src/web/save-bar/unsaved-changes-guard.tsx";
export type { UnsavedChangesGuardProps } from "./src/web/save-bar/unsaved-changes-guard.tsx";
export { LeaveGuards, useLeaveGuard } from "./src/web/save-bar/leave-guards.tsx";
export { FiltersDisclosure, useFiltersOpen } from "./src/web/search-filter/filters-disclosure.tsx";
export type {
  FiltersDisclosureProps,
  FiltersOpen,
} from "./src/web/search-filter/filters-disclosure.tsx";
export { GroupedList, useGroupDisclosure } from "./src/web/grouped-list/grouped-list.tsx";
export type {
  GroupDisclosure,
  GroupedListProps,
  ListGroup,
} from "./src/web/grouped-list/grouped-list.tsx";
export { NoMatch } from "./src/web/search-filter/no-match.tsx";
export type { NoMatchProps } from "./src/web/search-filter/no-match.tsx";
export { ResultsCount } from "./src/web/search-filter/results-count.tsx";
export type { ResultsCountProps } from "./src/web/search-filter/results-count.tsx";
export { SearchField } from "./src/web/search-filter/search-field.tsx";
export type { SearchFieldProps } from "./src/web/search-filter/search-field.tsx";
export { Sheet } from "./src/web/sheet/sheet.tsx";
export { Tag } from "./src/web/tag/tag.tsx";
export type { TagProps, TagRemove } from "./src/web/tag/tag.tsx";
export { Tooltip } from "./src/web/tooltip/tooltip.tsx";
export type { SheetProps } from "./src/web/sheet/sheet.tsx";
export { BackLink } from "./src/web/link/back-link.tsx";
export type { BackLinkProps, Destination } from "./src/web/link/back-link.tsx";
export { TextLink } from "./src/web/link/text-link.tsx";
export type { TextLinkProps } from "./src/web/link/text-link.tsx";
export {
  OwnerWordingProvider,
  TextProvider,
  TextRecorder,
  useText,
} from "./src/web/text/text.tsx";
export type {
  OnRendered,
  OwnerWording,
  TextProviderProps,
  WithOwnerWording,
} from "./src/web/text/text.tsx";
export { AvatarCircle, NeutralAvatar, UserMenu } from "./src/web/user-menu/user-menu.tsx";
export type {
  AvatarCircleProps,
  UserMenuEntry,
  UserMenuProps,
} from "./src/web/user-menu/user-menu.tsx";
export { errorToastText } from "./src/web/toast/error-toast-text.ts";
export { Toaster, toast } from "./src/web/toast/toast.tsx";
export type { ToastAction, ToastOptions } from "./src/web/toast/toast.tsx";
export type {
  AccountTab,
  AdministrationItem,
  AvatarPlacement,
  DashboardCard,
  UserMenuItem,
  WebModule,
  WebModuleFrame,
  WebModuleNav,
  WebModuleRoute,
} from "./src/module/web-module.ts";
export {
  ACCOUNT_PATH,
  assertWebModules,
  PREFERENCES_PATH,
  webModuleProblems,
} from "./src/module/web-module.ts";
export { ChartCaption, ChartFacts, ChartNoneInRange } from "./src/web/chart/chart-summary.tsx";
export type { ChartCaptionProps, ChartFactsProps } from "./src/web/chart/chart-summary.tsx";
export { RangePicker } from "./src/web/chart/range-picker.tsx";
export type { RangePickerProps } from "./src/web/chart/range-picker.tsx";
export type { ChartPoint, ChartScale, PlotPoint } from "./src/web/chart/series.ts";
export { plotPoints, seriesFacts } from "./src/web/chart/series.ts";
export { Sparkline, SparklinePeriod } from "./src/web/chart/sparkline.tsx";
export type { SparklineProps } from "./src/web/chart/sparkline.tsx";
export { TimeSeriesChart } from "./src/web/chart/time-series-chart.tsx";
export type { ChartGoal, TimeSeriesChartProps } from "./src/web/chart/time-series-chart.tsx";
