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
const measureName = runtime(
  "A standard measurement's name, looked up by its id wherever the measurement is listed or shown.",
);
const measureDescription = runtime(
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
const measure = { description: "The measurement's name", sample: "Weight" };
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
    "modules.biometrics.detail.noChange": {
      parameters: { date: date("The date of the reading it is compared with, already formatted") },
    },
    "modules.biometrics.detail.chartCaption": {
      parameters: {
        span: {
          description: "The dates of the first and latest readings, already formatted",
          sample: "3 Mar – 2 Apr",
        },
        count: count("readings the chart shows", 12),
      },
    },
    "modules.biometrics.detail.factTakenOn": {
      ...screenReaderText,
      parameters: { date: date("The date of the reading, already formatted") },
    },
    "modules.biometrics.checkIns.actions": { ...screenReaderText, parameters: { name: checkIn } },
    "modules.biometrics.trackingGroups.actions": {
      ...screenReaderText,
      parameters: { name: trackingGroup },
    },
    "modules.biometrics.overview.viewMeasurementHistory": {
      ...screenReaderText,
      parameters: { measurement: measure },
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
    "modules.biometrics.userText": {
      parameters: {
        text: {
          description: "A custom measurement's name or description, as the user typed it",
          sample: "Left shoulder discomfort",
        },
      },
    },
    "modules.biometrics.measure.energy": measureName,
    "modules.biometrics.measure.energy.description": measureDescription,
    "modules.biometrics.measure.fatigue": measureName,
    "modules.biometrics.measure.fatigue.description": measureDescription,
    "modules.biometrics.measure.soreness": measureName,
    "modules.biometrics.measure.soreness.description": measureDescription,
    "modules.biometrics.measure.pain": measureName,
    "modules.biometrics.measure.pain.description": measureDescription,
    "modules.biometrics.measure.perceived-stress": measureName,
    "modules.biometrics.measure.perceived-stress.description": measureDescription,
    "modules.biometrics.measure.height": measureName,
    "modules.biometrics.measure.height.description": measureDescription,
    "modules.biometrics.measure.weight": measureName,
    "modules.biometrics.measure.weight.description": measureDescription,
    "modules.biometrics.measure.neck": measureName,
    "modules.biometrics.measure.neck.description": measureDescription,
    "modules.biometrics.measure.chest": measureName,
    "modules.biometrics.measure.chest.description": measureDescription,
    "modules.biometrics.measure.waist": measureName,
    "modules.biometrics.measure.waist.description": measureDescription,
    "modules.biometrics.measure.hips": measureName,
    "modules.biometrics.measure.hips.description": measureDescription,
    "modules.biometrics.measure.upper-arm": measureName,
    "modules.biometrics.measure.upper-arm.description": measureDescription,
    "modules.biometrics.measure.forearm": measureName,
    "modules.biometrics.measure.forearm.description": measureDescription,
    "modules.biometrics.measure.thigh": measureName,
    "modules.biometrics.measure.thigh.description": measureDescription,
    "modules.biometrics.measure.calf": measureName,
    "modules.biometrics.measure.calf.description": measureDescription,
    "modules.biometrics.measure.body-fat": measureName,
    "modules.biometrics.measure.body-fat.description": measureDescription,
    "modules.biometrics.measure.muscle-mass": measureName,
    "modules.biometrics.measure.muscle-mass.description": measureDescription,
    "modules.biometrics.measure.lean-body-mass": measureName,
    "modules.biometrics.measure.lean-body-mass.description": measureDescription,
    "modules.biometrics.measure.body-water": measureName,
    "modules.biometrics.measure.body-water.description": measureDescription,
    "modules.biometrics.measure.resting-heart-rate": measureName,
    "modules.biometrics.measure.resting-heart-rate.description": measureDescription,
    "modules.biometrics.measure.systolic-blood-pressure": measureName,
    "modules.biometrics.measure.systolic-blood-pressure.description": measureDescription,
    "modules.biometrics.measure.diastolic-blood-pressure": measureName,
    "modules.biometrics.measure.diastolic-blood-pressure.description": measureDescription,
    "modules.biometrics.measure.heart-rate-variability": measureName,
    "modules.biometrics.measure.heart-rate-variability.description": measureDescription,
    "modules.biometrics.measure.resting-respiratory-rate": measureName,
    "modules.biometrics.measure.resting-respiratory-rate.description": measureDescription,
    "modules.biometrics.measure.blood-oxygen-saturation": measureName,
    "modules.biometrics.measure.blood-oxygen-saturation.description": measureDescription,
    "modules.biometrics.measure.body-temperature": measureName,
    "modules.biometrics.measure.body-temperature.description": measureDescription,
    "modules.biometrics.measure.bmi": measureName,
    "modules.biometrics.measure.bmi.description": measureDescription,
    "modules.biometrics.measure.waist-to-height": measureName,
    "modules.biometrics.measure.waist-to-height.description": measureDescription,
    "modules.biometrics.measure.waist-to-hip": measureName,
    "modules.biometrics.measure.waist-to-hip.description": measureDescription,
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
      parameters: { measure },
    },
    "modules.biometrics.trackingGroups.moveMemberDown": {
      ...screenReaderText,
      parameters: { measure },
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
    "modules.biometrics.overTime.title": { parameters: { measurement: measure } },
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
      parameters: { measure, value },
    },
    "modules.biometrics.recordings.removeLastDescription": {
      ...dialog("remove-reading", "description"),
      parameters: { measure, value },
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
    "modules.biometrics.recording.remove": { ...screenReaderText, parameters: { measure } },
    "modules.biometrics.recording.enterValue": validationMessage,
    "modules.biometrics.customMeasure.dimensionFixed": {
      parameters: {
        dimension: {
          description: "How the measurement is measured, as offered in the new measurement form",
          sample: "Mass (kg or lb)",
        },
      },
    },
    "modules.biometrics.customMeasure.dimension.mass": dimension,
    "modules.biometrics.customMeasure.dimension.length": dimension,
    "modules.biometrics.customMeasure.dimension.percent": dimension,
    "modules.biometrics.customMeasure.dimension.heart-rate": dimension,
    "modules.biometrics.customMeasure.dimension.pressure": dimension,
    "modules.biometrics.customMeasure.dimension.time": dimension,
    "modules.biometrics.customMeasure.dimension.respiratory-rate": dimension,
    "modules.biometrics.customMeasure.dimension.temperature": dimension,
    "modules.biometrics.customMeasure.dimension.count": dimension,
    "modules.biometrics.customMeasure.dimension.scale": dimension,
    "modules.biometrics.customMeasure.enterWholeNumber": validationMessage,
    "modules.biometrics.customMeasure.maxNotAboveMin": validationMessage,
    "modules.biometrics.customMeasure.labelTooLong": validationMessage,
    // Also shown above the Save button before the dialog opens.
    "modules.biometrics.customMeasure.goalWarning": {
      ...dialog("change-scale-range", "description"),
      parameters: { count: count("goals use the measurement", 2) },
    },
    "modules.biometrics.customMeasure.goalWarningTitle": dialog("change-scale-range", "title"),
    "modules.biometrics.customMeasure.changeRange": dialog("change-scale-range", "action"),
    "modules.biometrics.customMeasure.created": notification,
    "modules.biometrics.customMeasure.tooMany": {
      ...errorNotification,
      parameters: { limit: limit("custom measurements", "100") },
    },
    "modules.biometrics.customMeasure.saved": notification,
    "modules.biometrics.customMeasure.nameRequired": validationMessage,
    "modules.biometrics.customMeasure.nameTooLong": validationMessage,
    "modules.biometrics.customMeasure.descriptionTooLong": validationMessage,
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
    "modules.biometrics.checkIns.moveMemberUp": { ...screenReaderText, parameters: { measure } },
    "modules.biometrics.checkIns.moveMemberDown": { ...screenReaderText, parameters: { measure } },
    "modules.biometrics.checkIns.saved": notification,
    "modules.biometrics.checkIns.tooMany": {
      ...errorNotification,
      parameters: { limit: limit("check-ins", "50") },
    },
  },
};
