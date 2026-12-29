import { expect, test } from "vitest";
import { coreCatalogue } from "../../text/core-catalogue.ts";
import { createTextRenderer } from "../../text/translator.ts";
import { spokenTime } from "./spoken-time.ts";
import { seconds, type TimeValue } from "./time.ts";

const text = createTextRenderer({ bundled: coreCatalogue });

test.each<[TimeValue | null, string]>([
  [seconds(90), "1 minute 30 seconds"],
  [seconds(60), "1 minute"],
  [seconds(300), "5 minutes"],
  [seconds(45), "45 seconds"],
  [seconds(1), "1 second"],
  [seconds(61), "1 minute 1 second"],
  [{ low: seconds(120), high: seconds(180) }, "2 to 3 minutes"],
  [{ low: seconds(60), high: seconds(90) }, "1 minute to 1 minute 30 seconds"],
  [null, ""],
])("screen readers hear %j as %s", (value, spoken) => {
  expect(spokenTime(value, text)).toBe(spoken);
});
