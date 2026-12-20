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

const chartRange = {
  runtime: { description: "A chart range button's label, chosen by the range it shows." },
} as const;
const lastRange = {
  runtime: {
    description: 'The range a chart shows, inside sentences such as "in the last month".',
  },
} as const;

const count = { description: "How many readings the chart shows", sample: 12 } as const;
const range = { description: "The chart's range, such as month", sample: "month" };
const value = {
  description: "A reading's value with its unit, already formatted",
  sample: "82.4 kg",
};
const date = { description: "The date of the reading, already formatted", sample: "14 Mar" };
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
    "core.chart.range": screenReaderText,
    "core.chart.range.1M": chartRange,
    "core.chart.range.3M": chartRange,
    "core.chart.range.1Y": chartRange,
    "core.chart.range.All": chartRange,
    "core.chart.lastRange.1M": lastRange,
    "core.chart.lastRange.3M": lastRange,
    "core.chart.lastRange.1Y": lastRange,
    "core.chart.period": {
      parameters: {
        range,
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
          sample: "3 Mar – 2 Apr",
        },
        count,
      },
    },
    "core.chart.factTakenOn": { ...screenReaderText, parameters: { date } },
    "core.chart.noneInRange": { parameters: { range, value, date } },
  },
};
