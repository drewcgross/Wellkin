import type { RenderText } from "../../text/translator.ts";
import type { TimeValue } from "./time.ts";

/**
 * A time in words, for screen readers, which would read `1:30` as a clock time: "1 minute 30
 * seconds", "45 seconds", "2 to 3 minutes". Empty reads as `""`.
 */
export function spokenTime(value: TimeValue | null, text: RenderText): string {
  if (value === null) return "";
  if (typeof value === "number") return spokenSeconds(value, text);
  if (value.low % 60 === 0 && value.high % 60 === 0) {
    return text({
      key: "core.time.spoken.minutesRange",
      values: { low: String(value.low / 60), high: value.high / 60 },
    });
  }
  return text({
    key: "core.time.spoken.range",
    values: { low: spokenSeconds(value.low, text), high: spokenSeconds(value.high, text) },
  });
}

function spokenSeconds(total: number, text: RenderText): string {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  if (seconds === 0) return text({ key: "core.time.spoken.minutes", values: { minutes } });
  if (minutes === 0) return text({ key: "core.time.spoken.seconds", values: { seconds } });
  return text({ key: "core.time.spoken.minutesSeconds", values: { minutes, seconds } });
}
