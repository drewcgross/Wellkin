import {
  type CoreCatalogue,
  DateFormat,
  type DescriptorOf,
  formatDate,
  formatTime,
  TimeFormat,
  Weekday,
} from "@wellkin/core";
import { ControlWidth, Field, FieldRow, Select, useText } from "@wellkin/core/web";
import type { Capabilities } from "@wellkin/client";

type CoreText = DescriptorOf<CoreCatalogue>;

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
 * Date format and time format side by side, then first day of week. Each format option is today's
 * date or time written in it, so the user picks by what they will see.
 */
export function DateTimeFields({ value, onChange, timeZone, now }: DateTimeFieldsProps) {
  const text = useText();
  const say = (descriptor: CoreText) => text(descriptor);

  return (
    <>
      <FieldRow>
        <Field label={{ key: "core.preferences.dateFormat" } satisfies CoreText}>
          {(control) => (
            <Select
              {...control}
              value={value.dateFormat}
              className={ControlWidth.Medium}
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
          )}
        </Field>
        <Field label={{ key: "core.preferences.timeFormat" } satisfies CoreText}>
          {(control) => (
            <Select
              {...control}
              value={value.timeFormat}
              className={ControlWidth.Medium}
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
          )}
        </Field>
      </FieldRow>
      <Field
        label={{ key: "core.preferences.firstDayOfWeek" } satisfies CoreText}
        hint={{ key: "core.preferences.firstDayOfWeekNote" } satisfies CoreText}
      >
        {(control) => (
          <Select
            {...control}
            value={value.firstDayOfWeek}
            className={ControlWidth.Medium}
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
        )}
      </Field>
    </>
  );
}
