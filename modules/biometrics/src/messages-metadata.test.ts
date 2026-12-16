import { checkCatalogues, type EntryMetadata } from "@wellkin/core";
import { describe, expect, test } from "vitest";
import { biometricsMessages } from "../messages.ts";
import { biometricsMetadata } from "./messages-metadata.ts";
import { MEASUREMENTS, MeasurementCategory } from "./catalogue.ts";
import { DERIVED_MEASUREMENTS } from "./derived.ts";
import {
  PROVIDED_CHECK_INS,
  providedDescriptionKey,
  providedNameKey,
} from "./provided-check-ins.ts";
import { MEASUREMENT_KINDS } from "./web/measurement-draft.ts";

const entries: Readonly<Record<string, EntryMetadata | undefined>> = biometricsMetadata.entries;
const presentations = (keys: readonly string[]) => keys.map((key) => entries[key]?.presentation);

describe("Biometrics' content entry metadata", () => {
  test("conforms to its catalogue", () => {
    expect(
      checkCatalogues([
        {
          owner: "modules.biometrics",
          catalogue: biometricsMessages,
          metadata: biometricsMetadata,
        },
      ]),
    ).toEqual([]);
  });

  test("describes every key the code builds at runtime", () => {
    const runtimeKeys = [
      ...[...MEASUREMENTS, ...DERIVED_MEASUREMENTS].flatMap(({ nameKey, descriptionKey }) => [
        nameKey,
        descriptionKey,
      ]),
      ...MEASUREMENTS.flatMap((entry) =>
        "lowLabelKey" in entry ? [entry.lowLabelKey, entry.highLabelKey] : [],
      ),
      ...Object.values(MeasurementCategory).map(
        (category) => `modules.biometrics.category.${category}`,
      ),
      ...PROVIDED_CHECK_INS.flatMap(({ provided }) => [
        providedNameKey(provided),
        providedDescriptionKey(provided),
      ]),
      ...MEASUREMENT_KINDS.map((kind) => `modules.biometrics.customMeasurement.dimension.${kind}`),
    ];
    const undescribed = runtimeKeys.filter((key) => !entries[key]?.runtime?.description);
    expect(undescribed).toEqual([]);
  });

  test("groups each confirm dialog's title, description and action", () => {
    const groups: Record<string, string[]> = {};
    for (const [key, entry] of Object.entries(entries)) {
      if (entry?.dialog) (groups[entry.dialog.group] ??= []).push(`${entry.dialog.part} ${key}`);
    }
    for (const keys of Object.values(groups)) keys.sort();
    expect(groups).toEqual({
      "remove-reading": [
        "action modules.biometrics.recordings.removeConfirm",
        "description modules.biometrics.readingsTable.removeDescription",
        "description modules.biometrics.recordings.removeDescription",
        "description modules.biometrics.recordings.removeLastDescription",
        "title modules.biometrics.recordings.removeTitle",
      ],
      "change-scale-range": [
        "action modules.biometrics.customMeasurement.changeRange",
        "description modules.biometrics.customMeasurement.goalWarning",
        "title modules.biometrics.customMeasurement.goalWarningTitle",
      ],
      "delete-check-in": [
        "action modules.biometrics.checkIns.delete",
        "description modules.biometrics.checkIns.deleteDescription",
        "title modules.biometrics.checkIns.deleteTitle",
      ],
      "delete-tracking-group": [
        "action modules.biometrics.trackingGroups.delete",
        "description modules.biometrics.trackingGroups.deleteDescription",
        "title modules.biometrics.trackingGroups.deleteTitle",
      ],
    });
  });

  test("classifies the toasts it raises as notifications and field errors as validation messages", () => {
    const toasts = [
      "modules.biometrics.checkIns.saved",
      "modules.biometrics.checkIns.deleted",
      "modules.biometrics.checkIns.tooMany",
      "modules.biometrics.trackingGroups.saved",
      "modules.biometrics.trackingGroups.deleted",
      "modules.biometrics.trackingGroups.tooMany",
      "modules.biometrics.customMeasurement.created",
      "modules.biometrics.customMeasurement.saved",
      "modules.biometrics.customMeasurement.tooMany",
      "modules.biometrics.edit.saved",
      "modules.biometrics.recordings.corrected",
      "modules.biometrics.recordings.removed",
      "modules.biometrics.recordings.recordingRemoved",
      "modules.biometrics.sheet.saved",
    ];
    const fieldErrors = [
      "modules.biometrics.checkIns.enterName",
      "modules.biometrics.trackingGroups.enterName",
      "modules.biometrics.fields.enterNumber",
      "modules.biometrics.fields.enterDate",
      "modules.biometrics.fields.outsideLimits",
      "modules.biometrics.fields.outsideScale",
      "modules.biometrics.fields.inFuture",
      "modules.biometrics.fields.noteTooLong",
      "modules.biometrics.edit.enterTime",
      "modules.biometrics.recording.enterValue",
      "modules.biometrics.customMeasurement.enterWholeNumber",
      "modules.biometrics.customMeasurement.maxNotAboveMin",
      "modules.biometrics.customMeasurement.labelTooLong",
      "modules.biometrics.customMeasurement.nameRequired",
      "modules.biometrics.customMeasurement.nameTooLong",
      "modules.biometrics.customMeasurement.descriptionTooLong",
    ];
    expect(new Set(presentations(toasts))).toEqual(new Set(["notification"]));
    expect(new Set(presentations(fieldErrors))).toEqual(new Set(["validation-message"]));
  });
});
