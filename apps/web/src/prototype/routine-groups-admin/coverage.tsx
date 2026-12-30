/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). The muscles a group's routines work.
import { bodyFills, by, countsOf, gapsOf, names, plural, shown } from "./derive.ts";
import { Bodies, Counts, GapNotes, Icon } from "./ui.tsx";

/** Working sets by primary muscle, over the routines users would get. Collapsed on a phone. */
export function Coverage({ ids, phone }: { ids: string[]; phone: boolean }) {
  const ready = shown(ids);
  const left = ids.map(by).filter((r) => r.st);
  const total: Record<string, number> = {};
  for (const r of ready) for (const [m, n] of Object.entries(r.p)) total[m] = (total[m] ?? 0) + n;
  const counts = countsOf(total);
  const leaves = left.length ? `Leaves out ${names(left)}.` : "";
  const scope = left.length ? `the ${plural(ready.length, "ready routine")}` : "all routines";
  const about =
    `Prescribed working sets across ${scope}, counting each routine once. ${leaves}`.trim();
  const fill = bodyFills(
    total,
    ready.flatMap((r) => r.also),
  );
  const body = (
    <>
      <div className="mpr">
        <Bodies fill={fill} w={phone ? 52 : 60} h={phone ? 125 : 144} />
        {counts.length > 0 ? (
          <div className="grow">
            <Counts counts={counts} />
            <p className="fs legend">
              <span className="lgd">
                <i style={{ background: "var(--wk-figure-primary)" }} />
                Primary, counted
              </span>
              <span className="lgd">
                <i style={{ background: "var(--wk-figure-secondary)" }} />
                Secondary, not counted
              </span>
            </p>
          </div>
        ) : (
          <p>{ready.length ? "No working sets to count." : "No ready routines to count."}</p>
        )}
      </div>
      <GapNotes gaps={gapsOf(ready)} />
    </>
  );
  if (phone) {
    return (
      <details>
        <summary>
          <Icon name="chevronRight" size={18} />
          Primary muscle coverage
        </summary>
        <div className="mp2">
          <p className="fs">{about}</p>
          {body}
        </div>
      </details>
    );
  }
  return (
    <div className="mp2">
      <div>
        <h3 className="h4">Primary muscle coverage</h3>
        <p className="fs">{about}</p>
      </div>
      {body}
    </div>
  );
}
