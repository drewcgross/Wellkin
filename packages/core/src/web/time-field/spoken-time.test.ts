import { expect, test } from "vitest";
import { coreCatalogue } from "../../text/core-catalogue.ts";
import { createTextRenderer } from "../../text/translator.ts";
import { spokenTime } from "./spoken-time.ts";
import type { TimeValue } from "./time.ts";

const text = createTextRenderer({ bundled: coreCatalogue });

test.each<[TimeValue | null, string]>([
  [90, "1 minute 30 seconds"],
  [60, "1 minute"],
  [300, "5 minutes"],
  [45, "45 seconds"],
  [1, "1 second"],
  [61, "1 minute 1 second"],
  [{ low: 120, high: 180 }, "2 to 3 minutes"],
  [{ low: 60, high: 90 }, "1 minute to 1 minute 30 seconds"],
  [null, ""],
])("screen readers hear %j as %s", (value, spoken) => {
  expect(spokenTime(value, text)).toBe(spoken);
});
