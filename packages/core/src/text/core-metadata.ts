import {
  type ContentMetadata,
  type DialogPart,
  NotificationKind,
  Presentation,
} from "./content-metadata.ts";
import type { CoreCatalogue } from "./core-catalogue.ts";

const notification = { presentation: Presentation.Notification } as const;
const errorNotification = {
  presentation: Presentation.Notification,
  notification: { kind: NotificationKind.Error },
} as const;
const validationMessage = { presentation: Presentation.ValidationMessage } as const;
const screenReaderText = { presentation: Presentation.ScreenReaderText } as const;

const paceTime = {
  description: "The time the distance takes, already in words",
  sample: "5 minutes 30 seconds",
} as const;

const chartRange = {
  runtime: { description: "A chart range button's label, chosen by the range it shows." },
} as const;

const count = { description: "How many readings the chart shows", sample: 12 } as const;
const date = { description: "The date of the reading, already formatted", sample: "14 Mar" };
const minutes = { description: "Whole minutes in a length of time", sample: 1 } as const;
const seconds = { description: "Seconds past the whole minutes", sample: 30 } as const;
const step = {
  description: "How much one press of plus or minus changes a time, in words",
  sample: "15 seconds",
} as const;
const zone = { description: "A time zone's name", sample: "Pacific/Auckland" };
/** A time format option, chosen by the format it names, showing the time now in it. */
const timeFormat = (sample: string) =>
  ({
    runtime: { description: "A time format option, chosen by the format it names." },
    parameters: {
      example: { description: "The time now, already written in this format", sample },
    },
  }) as const;
const weekday = {
  runtime: { description: "A day of the week, chosen by the first day of week setting." },
} as const;

/** A part of the warning before unsaved changes are lost. */
const unsavedChanges = (part: DialogPart) =>
  ({
    presentation: Presentation.Dialog,
    dialog: { group: "discard-unsaved-changes", part },
  }) as const;

/** Metadata for core's content entries, beside `coreCatalogue`. */
export const coreMetadata: ContentMetadata<keyof CoreCatalogue> = {
  entries: {
    "core.actions.dismiss": screenReaderText,
    "core.frame.skipToMain": screenReaderText,
    "core.frame.navigation": screenReaderText,
    "core.userMenu.label": screenReaderText,
    "core.userMenu.avatar": screenReaderText,
    "core.home.greeting": {
      parameters: {
        name: {
          description: "The user's short name: their preferred name, else their first name",
          sample: "Ana",
        },
      },
    },
    "core.pageLoad.loading": screenReaderText,
    "core.unsavedChanges.title": unsavedChanges("title"),
    "core.unsavedChanges.description": {
      ...unsavedChanges("description"),
      parameters: {
        page: { description: "The page's heading, already written", sample: "Personal details" },
      },
    },
    "core.unsavedChanges.discard": unsavedChanges("action"),
    "core.unsavedChanges.keepEditing": unsavedChanges("action"),
    "core.preferences.timeZoneOption": {
      parameters: {
        zone,
        offset: { description: "The zone's offset from UTC, already formatted", sample: "UTC+13" },
      },
    },
    "core.preferences.timeFormat.12h": timeFormat("7:15 PM"),
    "core.preferences.timeFormat.24h": timeFormat("19:15"),
    "core.preferences.weekday.monday": weekday,
    "core.preferences.weekday.tuesday": weekday,
    "core.preferences.weekday.wednesday": weekday,
    "core.preferences.weekday.thursday": weekday,
    "core.preferences.weekday.friday": weekday,
    "core.preferences.weekday.saturday": weekday,
    "core.preferences.weekday.sunday": weekday,
    "core.preferences.saved": notification,
    "core.toast.region": screenReaderText,
    "core.toast.conflict": errorNotification,
    "core.toast.unavailable": errorNotification,
    "core.toast.internal": errorNotification,
    "core.toast.failed": errorNotification,
    "core.fieldErrors.invalid": validationMessage,
    "core.fieldErrors.tooSmall": validationMessage,
    "core.fieldErrors.tooBig": validationMessage,
    "core.fieldErrors.ruleViolation": validationMessage,
    "core.formField.labelWithUnit": {
      ...screenReaderText,
      parameters: {
        label: { description: "The field's label, already written", sample: "Load" },
        unit: { description: "The unit symbol shown after the field", sample: "kg" },
      },
    },
    "core.time.invalid": validationMessage,
    "core.time.minutes": {
      parameters: { minutes: { description: "Whole minutes, already written", sample: "5" } },
    },
    "core.time.minutesRange": {
      parameters: {
        low: { description: "The range's lower end in minutes, already written", sample: "2" },
        high: { description: "The range's upper end in minutes, already written", sample: "3" },
      },
    },
    "core.time.range": {
      parameters: {
        low: { description: "The range's lower end, already written", sample: "1:00" },
        high: { description: "The range's upper end, already written", sample: "1:30" },
      },
    },
    "core.time.less": { ...screenReaderText, parameters: { step } },
    "core.time.more": { ...screenReaderText, parameters: { step } },
    "core.time.spoken.minutes": { ...screenReaderText, parameters: { minutes } },
    "core.time.spoken.seconds": { ...screenReaderText, parameters: { seconds } },
    "core.time.spoken.minutesSeconds": { ...screenReaderText, parameters: { minutes, seconds } },
    "core.time.spoken.minutesRange": {
      ...screenReaderText,
      parameters: {
        low: { description: "The range's lower end in minutes, already written", sample: "2" },
        high: { description: "The range's upper end in minutes", sample: 3 },
      },
    },
    "core.time.spoken.range": {
      ...screenReaderText,
      parameters: {
        low: { description: "The range's lower end, already in words", sample: "1 minute" },
        high: {
          description: "The range's upper end, already in words",
          sample: "1 minute 30 seconds",
        },
      },
    },
    "core.pace.withUnit": {
      parameters: {
        pace: { description: "The pace or range of paces, already written", sample: "5:30–6:00" },
        unit: { description: "The pace's unit, already written", sample: "min/km" },
      },
    },
    "core.pace.spoken.kilometers": {
      ...screenReaderText,
      parameters: {
        time: paceTime,
        distance: { description: "The distance the pace is per, in kilometers", sample: 1 },
      },
    },
    "core.pace.spoken.miles": {
      ...screenReaderText,
      parameters: {
        time: paceTime,
        distance: { description: "The distance the pace is per, in miles", sample: 1 },
      },
    },
    "core.pace.spoken.meters": {
      ...screenReaderText,
      parameters: {
        time: paceTime,
        distance: { description: "The distance the pace is per, in meters", sample: 500 },
      },
    },
    "core.pace.spoken.yards": {
      ...screenReaderText,
      parameters: {
        time: paceTime,
        distance: { description: "The distance the pace is per, in yards", sample: 100 },
      },
    },
    "core.search.clear": screenReaderText,
    "core.filters.count": {
      parameters: { count: { description: "How many of a list's filters are on", sample: 2 } },
    },
    "core.filters.on": {
      ...screenReaderText,
      parameters: { count: { description: "How many of a list's filters are on", sample: 2 } },
    },
    "core.groupedList.count": {
      parameters: { count: { description: "How many of a list group's items match", sample: 12 } },
    },
    "core.chart.range": screenReaderText,
    "core.chart.range.1M": chartRange,
    "core.chart.range.3M": chartRange,
    "core.chart.range.1Y": chartRange,
    "core.chart.range.All": chartRange,
    "core.chart.period": {
      parameters: {
        period: {
          description: "The first and last dates of the selected period, already formatted",
          sample: "Sep 18 – Dec 18",
        },
      },
    },
    "core.chart.caption": {
      parameters: {
        span: {
          description: "The dates of the first and latest readings, already formatted",
          sample: "Mar 3 – Apr 2",
        },
        count,
      },
    },
    "core.chart.factTakenOn": { ...screenReaderText, parameters: { date } },
  },
};
