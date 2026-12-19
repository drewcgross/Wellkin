import { Presentation } from "@wellkin/core";
import { describe, expect, test } from "vitest";
import { addressOfView, NO_FILTER, viewOfAddress } from "./entries-view.ts";

const groups = ["modules.sleep.log", "modules.sleep.summary"] as const;

describe("a version's content entries page address", () => {
  test("a bare address lists every content entry with none open", () => {
    expect(viewOfAddress("", groups)).toEqual({ filter: NO_FILTER, entry: null });
    expect(addressOfView({ filter: NO_FILTER, entry: null })).toBe("");
  });

  test("it holds the search, every filter and the open content entry, and reads back the same", () => {
    const view = {
      filter: {
        search: "night",
        group: "modules.sleep.log",
        presentation: Presentation.Notification,
        customizedOnly: true,
      },
      entry: "modules.sleep.log.saved",
    };
    const address = addressOfView(view);
    expect(address).toBe(
      "?search=night&group=modules.sleep.log&type=notification&customized=only&entry=modules.sleep.log.saved",
    );
    expect(viewOfAddress(address, groups)).toEqual(view);
  });

  test("a filter left at its default stays out of the address", () => {
    expect(addressOfView({ filter: { ...NO_FILTER, customizedOnly: true }, entry: null })).toBe(
      "?customized=only",
    );
  });

  test("a key group or presentation type the version doesn't have lists everything instead", () => {
    expect(viewOfAddress("?group=modules.goals&type=poster&customized=yes", groups)).toEqual({
      filter: NO_FILTER,
      entry: null,
    });
  });
});
