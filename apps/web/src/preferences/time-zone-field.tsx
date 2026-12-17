import { type CoreCatalogue, type DescriptorOf, LOCALE } from "@wellkin/core";
import { ControlWidth, Field, Select, useText } from "@wellkin/core/web";

type CoreText = DescriptorOf<CoreCatalogue>;

export interface TimeZoneFieldProps {
  /** IANA name. */
  value: string;
  onChange: (value: string) => void;
  /** The zone this device runs in; offered as a shortcut while it differs from `value`. */
  deviceTimeZone: string;
  /** The instant offsets are labelled at; they change with DST. */
  now: Date;
}

/** An IANA timezone select labelled with UTC offsets, plus a device-zone shortcut. */
export function TimeZoneField({ value, onChange, deviceTimeZone, now }: TimeZoneFieldProps) {
  const text = useText();
  const zones = zoneList([value, deviceTimeZone]);

  return (
    <Field
      label={{ key: "core.preferences.timeZone" } satisfies CoreText}
      hint={{ key: "core.preferences.timeZoneNote" } satisfies CoreText}
    >
      {(control) => (
        <div className="flex flex-wrap items-center gap-x-3">
          <Select
            {...control}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className={ControlWidth.Long}
          >
            {zones.map((zone) => (
              <option key={zone} value={zone}>
                {text({
                  key: "core.preferences.timeZoneOption",
                  values: { zone: zoneName(zone), offset: utcOffset(zone, now) },
                } satisfies CoreText)}
              </option>
            ))}
          </Select>
          {value !== deviceTimeZone && (
            <button
              type="button"
              onClick={() => onChange(deviceTimeZone)}
              className="text-primary min-h-11 font-semibold underline"
            >
              {text({ key: "core.preferences.useDeviceTimeZone" } satisfies CoreText)}
            </button>
          )}
        </div>
      )}
    </Field>
  );
}

// The runtime's IANA list can omit names it treats as aliases ("UTC" in some engines), so the
// zones in play are always offered.
function zoneList(required: readonly string[]): string[] {
  const zones = new Set(Intl.supportedValuesOf("timeZone"));
  for (const zone of required) zones.add(zone);
  return [...zones].toSorted((a, b) => a.localeCompare(b, LOCALE));
}

const zoneName = (zone: string) => zone.replaceAll("_", " ");

/** "UTC+5:45", "UTC-8", or "UTC" at `now`, from Intl's "GMT+5:45"-style short offset. */
function utcOffset(zone: string, now: Date): string {
  const offset = new Intl.DateTimeFormat(LOCALE, { timeZone: zone, timeZoneName: "shortOffset" })
    .formatToParts(now)
    .find((part) => part.type === "timeZoneName")?.value;
  return (offset ?? "GMT").replace("GMT", "UTC");
}
