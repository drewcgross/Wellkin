import {
  type CoreCatalogue,
  DateFormat,
  type DescriptorOf,
  formatDate,
  formatTime,
  TimeFormat,
  Weekday,
} from "@wellkin/core";
import { Select, useText } from "@wellkin/core/web";
import type { Capabilities } from "@wellkin/client";
import { useId } from "react";

type Prefs = Capabilities["core.prefs.get"]["output"];
export type DateTimeFormats = Pick<Prefs, "dateFormat" | "timeFormat" | "firstDayOfWeek">;

export interface DateTimeFieldsProps {
  value: DateTimeFormats;
  onChange: (value: DateTimeFormats) => void;
  /** The zone the examples are written in: the one the form shows. */
  timeZone: string;
  /** The instant each format option is written as an example of. */
  now: Date;
}

const DATE_FORMATS = Object.values(DateFormat);
const TIME_FORMATS = Object.values(TimeFormat);
const WEEKDAYS = Object.values(Weekday);

/** The option a select's raw value names, or `current` if it names none. */
const chosen = <T extends string>(options: readonly T[], raw: string, current: T): T =>
  options.find((option) => option === raw) ?? current;

/**
 * Date format, time format and first day of week. Each format option is today's date or time
 * written in it, so the user picks by what they will see.
 */
export function DateTimeFields({ value, onChange, timeZone, now }: DateTimeFieldsProps) {
  const text = useText();
  const say = (descriptor: DescriptorOf<CoreCatalogue>) => text(descriptor);
  const id = useId();
  const ids = {
    dateFormat: `${id}-date`,
    timeFormat: `${id}-time`,
    firstDay: `${id}-week`,
    firstDayNote: `${id}-week-note`,
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor={ids.dateFormat} className="font-semibold">
            {say({ key: "core.preferences.dateFormat" })}
          </label>
          <Select
            id={ids.dateFormat}
            value={value.dateFormat}
            onChange={(event) =>
              onChange({
                ...value,
                dateFormat: chosen(DATE_FORMATS, event.target.value, value.dateFormat),
              })
            }
          >
            {DATE_FORMATS.map((dateFormat) => (
              <option key={dateFormat} value={dateFormat}>
                {formatDate(now, { timeZone, dateFormat })}
              </option>
            ))}
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor={ids.timeFormat} className="font-semibold">
            {say({ key: "core.preferences.timeFormat" })}
          </label>
          <Select
            id={ids.timeFormat}
            value={value.timeFormat}
            onChange={(event) =>
              onChange({
                ...value,
                timeFormat: chosen(TIME_FORMATS, event.target.value, value.timeFormat),
              })
            }
          >
            {TIME_FORMATS.map((timeFormat) => (
              <option key={timeFormat} value={timeFormat}>
                {say({
                  key: `core.preferences.timeFormat.${timeFormat}`,
                  values: { example: formatTime(now, { timeZone, timeFormat }) },
                })}
              </option>
            ))}
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor={ids.firstDay} className="font-semibold">
          {say({ key: "core.preferences.firstDayOfWeek" })}
        </label>
        <Select
          id={ids.firstDay}
          value={value.firstDayOfWeek}
          aria-describedby={ids.firstDayNote}
          className="sm:w-80"
          onChange={(event) =>
            onChange({
              ...value,
              firstDayOfWeek: chosen(WEEKDAYS, event.target.value, value.firstDayOfWeek),
            })
          }
        >
          {WEEKDAYS.map((weekday) => (
            <option key={weekday} value={weekday}>
              {say({ key: `core.preferences.weekday.${weekday}` })}
            </option>
          ))}
        </Select>
        <p id={ids.firstDayNote} className="text-text-muted text-sm">
          {say({ key: "core.preferences.firstDayOfWeekNote" })}
        </p>
      </div>
    </div>
  );
}
