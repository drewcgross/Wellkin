import { checkCatalogues, type EntryMetadata } from "@wellkin/core";
import { describe, expect, test } from "vitest";
import { goalsMessages } from "../messages.ts";
import { Direction, GoalState } from "./goal-terms.ts";
import { goalsMetadata } from "./messages-metadata.ts";

const entries: Readonly<Record<string, EntryMetadata | undefined>> = goalsMetadata.entries;
const presentations = (keys: readonly string[]) => keys.map((key) => entries[key]?.presentation);

describe("Goals' content entry metadata", () => {
  test("conforms to its catalogue", () => {
    expect(
      checkCatalogues([
        { owner: "modules.goals", catalogue: goalsMessages, metadata: goalsMetadata },
      ]),
    ).toEqual([]);
  });

  test("describes every key the code builds at runtime", () => {
    const runtimeKeys = [
      ...Object.values(GoalState).map((state) => `modules.goals.detail.eyebrow.${state}`),
      ...Object.values(Direction).flatMap((direction) => [
        `modules.goals.target.${direction}`,
        `modules.goals.new.directionInferred.${direction}`,
      ]),
    ];
    const undescribed = runtimeKeys.filter((key) => !entries[key]?.runtime?.description);
    expect(undescribed).toEqual([]);
  });

  test("groups the close dialog's title, description and action", () => {
    const groups: Record<string, string[]> = {};
    for (const [key, entry] of Object.entries(entries)) {
      if (entry?.dialog) (groups[entry.dialog.group] ??= []).push(`${entry.dialog.part} ${key}`);
    }
    for (const keys of Object.values(groups)) keys.sort();
    expect(groups).toEqual({
      "close-goal": [
        "action modules.goals.close.action",
        "description modules.goals.close.description",
        "title modules.goals.close.title",
      ],
    });
  });

  test("classifies toasts as notifications, field errors as validation messages and hidden labels as screen reader text", () => {
    const toasts = [
      "modules.goals.close.closed",
      "modules.goals.edit.saved",
      "modules.goals.new.saved",
    ];
    const fieldErrors = [
      "modules.goals.close.noteTooLong",
      "modules.goals.new.chooseMeasurement",
      "modules.goals.new.chooseDirection",
      "modules.goals.new.enterNumber",
      "modules.goals.new.outsideLimits",
      "modules.goals.new.outsideScale",
      "modules.goals.new.inPast",
    ];
    const hidden = [
      "modules.goals.detail.actions",
      "modules.goals.past.caption",
      "modules.goals.detail.progress",
    ];
    expect(new Set(presentations(toasts))).toEqual(new Set(["notification"]));
    expect(new Set(presentations(fieldErrors))).toEqual(new Set(["validation-message"]));
    expect(new Set(presentations(hidden))).toEqual(new Set(["screen-reader-text"]));
  });
});
