import { LOCALE } from "@wellkin/core";
import { useId } from "react";
import type { CoreCatalogue, DescriptorOf } from "@wellkin/core";
import { useText } from "@wellkin/core/web";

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
  const say = (descriptor: DescriptorOf<CoreCatalogue>) => text(descriptor);
  const id = useId();
  const noteId = `${id}-note`;
  const zones = zoneList([value, deviceTimeZone]);

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-semibold">
        {say({ key: "core.preferences.timeZone" })}
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <select
          id={id}
          value={value}
          aria-describedby={noteId}
          onChange={(event) => onChange(event.target.value)}
          className="border-border-strong bg-surface text-text min-h-11 w-80 max-w-full rounded-lg border px-3"
        >
          {zones.map((zone) => (
            <option key={zone} value={zone}>
              {say({
                key: "core.preferences.timeZoneOption",
                values: { zone: zoneName(zone), offset: utcOffset(zone, now) },
              })}
            </option>
          ))}
        </select>
        {value !== deviceTimeZone && (
          <button
            type="button"
            onClick={() => onChange(deviceTimeZone)}
            className="text-primary min-h-11 font-semibold underline"
          >
            {/* oxlint-disable-next-line wellkin/fixed-control-label -- known debt, GitHub issue 124 */}
            {say({
              key: "core.preferences.useDeviceTimeZone",
              values: { zone: zoneName(deviceTimeZone) },
            })}
          </button>
        )}
      </div>
      <p id={noteId} className="text-text-muted text-sm">
        {say({ key: "core.preferences.timeZoneNote" })}
      </p>
    </div>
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
