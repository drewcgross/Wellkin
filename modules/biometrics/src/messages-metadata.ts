import { type ContentMetadata, NotificationKind, Presentation } from "@wellkin/core";
import type { BiometricsMessages } from "../messages.ts";

// Metadata for Biometrics' content entries, beside `biometricsMessages`. Entries not listed are
// page text with no parameters.

const notification = { presentation: Presentation.Notification } as const;
const errorNotification = {
  presentation: Presentation.Notification,
  notification: { kind: NotificationKind.Error },
} as const;
const validationMessage = { presentation: Presentation.ValidationMessage } as const;
const screenReaderText = { presentation: Presentation.ScreenReaderText } as const;

const dialog = (group: string, part: "title" | "description" | "action") =>
  ({ presentation: Presentation.Dialog, dialog: { group, part } }) as const;

const runtime = (description: string) => ({ runtime: { description } }) as const;
const measurementName = runtime(
  "A standard measurement's name, looked up by its id wherever the measurement is listed or shown.",
);
const measurementDescription = runtime(
  "A standard measurement's description, looked up by its id on its page and in the catalogue.",
);
const scaleLabel = runtime(
  "What an end of a standard measurement's scale means, chosen by the measurement it rates.",
);
const category = runtime(
  "A measurement category's name, chosen by category in the catalogue's filters and headings.",
);
const checkInName = runtime(
  "A provided check-in's name, chosen by which provided check-in it is, until the user renames it.",
);
const checkInDescription = runtime(
  "A provided check-in's description, chosen by which provided check-in it is, until the user changes it.",
);
const dimension = runtime(
  "A way a custom measurement can be measured, chosen by kind in the new measurement form.",
);

const count = (what: string, sample: number) => ({ description: `How many ${what}`, sample });
const limit = (what: string, sample: string) => ({
  description: `The most ${what} a user can have`,
  sample,
});
const date = (description: string) => ({ description, sample: "14 Mar" });
const time = { description: "The time of day, already formatted", sample: "7:30 am" };
const measurement = { description: "The measurement's name", sample: "Weight" };
const value = { description: "The value with its unit, already formatted", sample: "82.4 kg" };
const checkIn = { description: "The check-in's name", sample: "Daily check-in" };
const trackingGroup = { description: "The tracking group's name", sample: "Heart health" };
const when = {
  description: "When the reading was taken: its date, and its time if it has one",
  sample: "14 Mar, 7:30 am",
};
const bound = (end: "lowest" | "highest", sample: string) => ({
  description: `The ${end} value allowed, already formatted`,
  sample,
});
const scaleValue = { description: "A value on the scale", sample: "7" };
const scaleMax = { description: "The scale's highest value", sample: "10" };

/** Metadata for Biometrics' content entries, beside `biometricsMessages`. */
export const biometricsMetadata: ContentMetadata<keyof BiometricsMessages> = {
  entries: {
    "modules.biometrics.catalogue.filtersOn": { parameters: { count: count("filters are on", 2) } },
    "modules.biometrics.sheet.measurements": screenReaderText,
    "modules.biometrics.sheet.latest": {
      parameters: { value, date: date("The date of the latest reading, already formatted") },
    },
    "modules.biometrics.sheet.entered": { parameters: { count: count("readings are entered", 3) } },
    "modules.biometrics.sheet.saved": {
      ...notification,
      parameters: { count: count("readings were saved", 3) },
    },
    "modules.biometrics.detail.change": {
      parameters: {
        change: {
          description: "The change with its sign and unit, already formatted",
          sample: "+1.2 kg",
        },
        date: date("The date of the reading it is compared with, already formatted"),
      },
    },
    "modules.biometrics.detail.changePoints": {
      parameters: {
        change: {
          description: "The change in percentage points with its sign, already formatted",
          sample: "+0.4",
        },
        date: date("The date of the reading it is compared with, already formatted"),
      },
    },
    "modules.biometrics.detail.noChange": {
      parameters: { date: date("The date of the reading it is compared with, already formatted") },
    },
    "modules.biometrics.checkIns.actions": { ...screenReaderText, parameters: { name: checkIn } },
    "modules.biometrics.trackingGroups.actions": {
      ...screenReaderText,
      parameters: { name: trackingGroup },
    },
    "modules.biometrics.overview.viewMeasurementHistory": {
      ...screenReaderText,
      parameters: { measurement: measurement },
    },
    "modules.biometrics.readingsTable.date": screenReaderText,
    "modules.biometrics.readingsTable.value": screenReaderText,
    "modules.biometrics.readingsTable.note": screenReaderText,
    "modules.biometrics.readingsTable.actionsColumn": screenReaderText,
    "modules.biometrics.readingsTable.when": {
      parameters: { date: date("The date of the reading, already formatted"), time },
    },
    "modules.biometrics.readingsTable.actions": {
      ...screenReaderText,
      parameters: { value, when },
    },
    "modules.biometrics.readingsTable.removeDescription": {
      ...dialog("remove-reading", "description"),
      parameters: { value, when },
    },
    "modules.biometrics.overview.checkInIntro": { parameters: { name: checkIn } },
    "modules.biometrics.overview.groupFirstFew": {
      parameters: {
        shown: count("measurements are shown", 6),
        total: count("measurements the group holds", 9),
      },
    },
    "modules.biometrics.userText": {
      parameters: {
        text: {
          description: "A custom measurement's name or description, as the user typed it",
          sample: "Left shoulder discomfort",
        },
      },
    },
    "modules.biometrics.measurement.energy": measurementName,
    "modules.biometrics.measurement.energy.description": measurementDescription,
    "modules.biometrics.measurement.fatigue": measurementName,
    "modules.biometrics.measurement.fatigue.description": measurementDescription,
    "modules.biometrics.measurement.soreness": measurementName,
    "modules.biometrics.measurement.soreness.description": measurementDescription,
    "modules.biometrics.measurement.pain": measurementName,
    "modules.biometrics.measurement.pain.description": measurementDescription,
    "modules.biometrics.measurement.perceived-stress": measurementName,
    "modules.biometrics.measurement.perceived-stress.description": measurementDescription,
    "modules.biometrics.measurement.height": measurementName,
    "modules.biometrics.measurement.height.description": measurementDescription,
    "modules.biometrics.measurement.weight": measurementName,
    "modules.biometrics.measurement.weight.description": measurementDescription,
    "modules.biometrics.measurement.neck": measurementName,
    "modules.biometrics.measurement.neck.description": measurementDescription,
    "modules.biometrics.measurement.chest": measurementName,
    "modules.biometrics.measurement.chest.description": measurementDescription,
    "modules.biometrics.measurement.waist": measurementName,
    "modules.biometrics.measurement.waist.description": measurementDescription,
    "modules.biometrics.measurement.hips": measurementName,
    "modules.biometrics.measurement.hips.description": measurementDescription,
    "modules.biometrics.measurement.upper-arm": measurementName,
    "modules.biometrics.measurement.upper-arm.description": measurementDescription,
    "modules.biometrics.measurement.forearm": measurementName,
    "modules.biometrics.measurement.forearm.description": measurementDescription,
    "modules.biometrics.measurement.thigh": measurementName,
    "modules.biometrics.measurement.thigh.description": measurementDescription,
    "modules.biometrics.measurement.calf": measurementName,
    "modules.biometrics.measurement.calf.description": measurementDescription,
    "modules.biometrics.measurement.body-fat": measurementName,
    "modules.biometrics.measurement.body-fat.description": measurementDescription,
    "modules.biometrics.measurement.muscle-mass": measurementName,
    "modules.biometrics.measurement.muscle-mass.description": measurementDescription,
    "modules.biometrics.measurement.lean-body-mass": measurementName,
    "modules.biometrics.measurement.lean-body-mass.description": measurementDescription,
    "modules.biometrics.measurement.body-water": measurementName,
    "modules.biometrics.measurement.body-water.description": measurementDescription,
    "modules.biometrics.measurement.resting-heart-rate": measurementName,
    "modules.biometrics.measurement.resting-heart-rate.description": measurementDescription,
    "modules.biometrics.measurement.systolic-blood-pressure": measurementName,
    "modules.biometrics.measurement.systolic-blood-pressure.description": measurementDescription,
    "modules.biometrics.measurement.diastolic-blood-pressure": measurementName,
    "modules.biometrics.measurement.diastolic-blood-pressure.description": measurementDescription,
    "modules.biometrics.measurement.heart-rate-variability": measurementName,
    "modules.biometrics.measurement.heart-rate-variability.description": measurementDescription,
    "modules.biometrics.measurement.resting-respiratory-rate": measurementName,
    "modules.biometrics.measurement.resting-respiratory-rate.description": measurementDescription,
    "modules.biometrics.measurement.blood-oxygen-saturation": measurementName,
    "modules.biometrics.measurement.blood-oxygen-saturation.description": measurementDescription,
    "modules.biometrics.measurement.body-temperature": measurementName,
    "modules.biometrics.measurement.body-temperature.description": measurementDescription,
    "modules.biometrics.measurement.bmi": measurementName,
    "modules.biometrics.measurement.bmi.description": measurementDescription,
    "modules.biometrics.measurement.waist-to-height": measurementName,
    "modules.biometrics.measurement.waist-to-height.description": measurementDescription,
    "modules.biometrics.measurement.waist-to-hip": measurementName,
    "modules.biometrics.measurement.waist-to-hip.description": measurementDescription,
    "modules.biometrics.scale.none": scaleLabel,
    "modules.biometrics.scale.veryHigh": scaleLabel,
    "modules.biometrics.scale.worstImaginable": scaleLabel,
    "modules.biometrics.scale.ends": {
      parameters: {
        min: bound("lowest", "0"),
        low: { description: "What the lowest value means", sample: "None" },
        max: bound("highest", "10"),
        high: { description: "What the highest value means", sample: "Worst imaginable" },
      },
    },
    "modules.biometrics.scale.value": { parameters: { value: scaleValue, max: scaleMax } },
    "modules.biometrics.scale.valueSpoken": {
      ...screenReaderText,
      parameters: { value: scaleValue, max: scaleMax },
    },
    "modules.biometrics.category.general": category,
    "modules.biometrics.category.body-circumference": category,
    "modules.biometrics.category.body-composition": category,
    "modules.biometrics.category.cardiovascular": category,
    "modules.biometrics.category.respiratory": category,
    "modules.biometrics.category.general-physiological": category,
    "modules.biometrics.category.subjective": category,
    "modules.biometrics.category.derived": category,
    "modules.biometrics.catalogue.count": {
      parameters: { count: count("measurements are listed", 24) },
    },
    "modules.biometrics.groups.descriptionHint": {
      parameters: {
        limit: { description: "The most characters a description can have", sample: "120" },
      },
    },
    "modules.biometrics.trackingGroups.enterName": validationMessage,
    "modules.biometrics.trackingGroups.membersOf": {
      ...screenReaderText,
      parameters: { name: trackingGroup },
    },
    "modules.biometrics.trackingGroups.moveMemberUp": {
      ...screenReaderText,
      parameters: { measurement },
    },
    "modules.biometrics.trackingGroups.moveMemberDown": {
      ...screenReaderText,
      parameters: { measurement },
    },
    "modules.biometrics.trackingGroups.saved": notification,
    "modules.biometrics.trackingGroups.tooMany": {
      ...errorNotification,
      parameters: { limit: limit("tracking groups", "50") },
    },
    // Also the row menu's Delete item, which opens the dialog.
    "modules.biometrics.trackingGroups.delete": dialog("delete-tracking-group", "action"),
    "modules.biometrics.trackingGroups.deleteTitle": {
      ...dialog("delete-tracking-group", "title"),
      parameters: { name: trackingGroup },
    },
    "modules.biometrics.trackingGroups.deleteDescription": dialog(
      "delete-tracking-group",
      "description",
    ),
    "modules.biometrics.trackingGroups.deleted": notification,
    "modules.biometrics.latest": {
      parameters: { date: date("The date of the latest reading, already formatted") },
    },
    "modules.biometrics.overTime.title": { parameters: { measurement: measurement } },
    "modules.biometrics.definition.earlierScale": {
      parameters: { min: bound("lowest", "0"), max: bound("highest", "5") },
    },
    "modules.biometrics.readings.edit": screenReaderText,
    "modules.biometrics.edit.enterTime": validationMessage,
    "modules.biometrics.edit.saved": notification,
    "modules.biometrics.recordings.title": screenReaderText,
    "modules.biometrics.recordings.when": {
      ...screenReaderText,
      parameters: { date: date("The date of the recording, already formatted"), time },
    },
    "modules.biometrics.recordings.correct": screenReaderText,
    "modules.biometrics.recordings.corrected": notification,
    "modules.biometrics.recordings.removeTitle": dialog("remove-reading", "title"),
    "modules.biometrics.recordings.removeDescription": {
      ...dialog("remove-reading", "description"),
      parameters: { measurement, value },
    },
    "modules.biometrics.recordings.removeLastDescription": {
      ...dialog("remove-reading", "description"),
      parameters: { measurement, value },
    },
    "modules.biometrics.recordings.removeConfirm": dialog("remove-reading", "action"),
    "modules.biometrics.recordings.removed": notification,
    "modules.biometrics.recordings.recordingRemoved": notification,
    "modules.biometrics.fields.enterNumber": validationMessage,
    "modules.biometrics.fields.enterDate": validationMessage,
    "modules.biometrics.fields.outsideLimits": {
      ...validationMessage,
      parameters: {
        min: { description: "The lowest value allowed, with its unit", sample: "20 kg" },
        max: { description: "The highest value allowed, with its unit", sample: "400 kg" },
      },
    },
    "modules.biometrics.fields.outsideScale": {
      ...validationMessage,
      parameters: { min: bound("lowest", "0"), max: bound("highest", "10") },
    },
    "modules.biometrics.fields.inFuture": validationMessage,
    "modules.biometrics.fields.noteTooLong": validationMessage,
    "modules.biometrics.recording.remove": { ...screenReaderText, parameters: { measurement } },
    "modules.biometrics.recording.enterValue": validationMessage,
    "modules.biometrics.customMeasurement.dimensionFixed": {
      parameters: {
        dimension: {
          description: "How the measurement is measured, as offered in the new measurement form",
          sample: "Mass (kg or lb)",
        },
      },
    },
    "modules.biometrics.customMeasurement.dimension.mass": dimension,
    "modules.biometrics.customMeasurement.dimension.length": dimension,
    "modules.biometrics.customMeasurement.dimension.percent": dimension,
    "modules.biometrics.customMeasurement.dimension.heart-rate": dimension,
    "modules.biometrics.customMeasurement.dimension.pressure": dimension,
    "modules.biometrics.customMeasurement.dimension.time": dimension,
    "modules.biometrics.customMeasurement.dimension.respiratory-rate": dimension,
    "modules.biometrics.customMeasurement.dimension.temperature": dimension,
    "modules.biometrics.customMeasurement.dimension.count": dimension,
    "modules.biometrics.customMeasurement.dimension.scale": dimension,
    "modules.biometrics.customMeasurement.enterWholeNumber": validationMessage,
    "modules.biometrics.customMeasurement.maxNotAboveMin": validationMessage,
    "modules.biometrics.customMeasurement.labelTooLong": validationMessage,
    // Also shown above the Save button before the dialog opens.
    "modules.biometrics.customMeasurement.goalWarning": {
      ...dialog("change-scale-range", "description"),
      parameters: { count: count("goals use the measurement", 2) },
    },
    "modules.biometrics.customMeasurement.goalWarningTitle": dialog("change-scale-range", "title"),
    "modules.biometrics.customMeasurement.changeRange": dialog("change-scale-range", "action"),
    "modules.biometrics.customMeasurement.created": notification,
    "modules.biometrics.customMeasurement.tooMany": {
      ...errorNotification,
      parameters: { limit: limit("custom measurements", "100") },
    },
    "modules.biometrics.customMeasurement.saved": notification,
    "modules.biometrics.customMeasurement.nameRequired": validationMessage,
    "modules.biometrics.customMeasurement.nameTooLong": validationMessage,
    "modules.biometrics.customMeasurement.descriptionTooLong": validationMessage,
    "modules.biometrics.checkIn.daily": checkInName,
    "modules.biometrics.checkIn.weekly": checkInName,
    "modules.biometrics.checkIn.recovery": checkInName,
    "modules.biometrics.checkIn.daily.description": checkInDescription,
    "modules.biometrics.checkIn.weekly.description": checkInDescription,
    "modules.biometrics.checkIn.recovery.description": checkInDescription,
    // Also the row menu's Delete item, which opens the dialog.
    "modules.biometrics.checkIns.delete": dialog("delete-check-in", "action"),
    "modules.biometrics.checkIns.deleteTitle": {
      ...dialog("delete-check-in", "title"),
      parameters: { name: checkIn },
    },
    "modules.biometrics.checkIns.deleteDescription": dialog("delete-check-in", "description"),
    "modules.biometrics.checkIns.deleted": notification,
    "modules.biometrics.checkIns.enterName": validationMessage,
    "modules.biometrics.checkIns.membersOf": { ...screenReaderText, parameters: { name: checkIn } },
    "modules.biometrics.checkIns.moveMemberUp": {
      ...screenReaderText,
      parameters: { measurement },
    },
    "modules.biometrics.checkIns.moveMemberDown": {
      ...screenReaderText,
      parameters: { measurement },
    },
    "modules.biometrics.checkIns.saved": notification,
    "modules.biometrics.checkIns.tooMany": {
      ...errorNotification,
      parameters: { limit: limit("check-ins", "50") },
    },
  },
};
