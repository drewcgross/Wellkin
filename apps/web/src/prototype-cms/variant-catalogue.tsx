// PROTOTYPE (CMS, throwaway). Variant A, "Catalogue": the CMS is the catalogue itself. Owners down
// the left (core, then each module, as the catalogues are owned), every key a row, filter by
// where it shows. Hidden text is just rows with a surface badge and a "Show it" button.
import { ChevronDown, ChevronRight, Search } from "lucide-react";
import { Fragment, useState } from "react";
import { ENTRIES, OWNERS, SURFACES, type Surface } from "./cms-model.ts";
import { useCms } from "./cms-store.tsx";
import { EditBox, SurfaceBadge, currentText } from "./shared.tsx";

export const name = "Catalogue table";

export function VariantCatalogue() {
  const { overrides } = useCms();
  const [owner, setOwner] = useState("core");
  const [query, setQuery] = useState("");
  const [surfaces, setSurfaces] = useState<Set<Surface>>(new Set());
  const [changedOnly, setChangedOnly] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const q = query.toLowerCase();
  const rows = ENTRIES.filter(
    (e) =>
      (q ? true : e.owner === owner) &&
      (surfaces.size === 0 || surfaces.has(e.surface)) &&
      (!changedOnly || e.key in overrides) &&
      (!q ||
        e.key.toLowerCase().includes(q) ||
        currentText(e, overrides).toLowerCase().includes(q)),
  );

  return (
    <div className="flex gap-6">
      <aside className="w-56 shrink-0">
        <h1 className="mb-4 text-2xl">Text</h1>
        <ul className="flex flex-col gap-1">
          {OWNERS.map((o) => {
            const all = ENTRIES.filter((e) => e.owner === o.id);
            const changed = all.filter((e) => e.key in overrides).length;
            return (
              <li key={o.id}>
                <button
                  type="button"
                  onClick={() => {
                    setOwner(o.id);
                    setQuery("");
                  }}
                  className={`w-full rounded-md px-3 py-2 text-left ${owner === o.id && !q ? "bg-selected/50 font-bold" : "hover:bg-selected/30"}`}
                >
                  {o.label}
                  <div className="text-text-muted text-xs">
                    {all.length} texts{changed > 0 && ` · ${changed} changed`}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
        <h2 className="text-text-muted mt-6 mb-2 text-sm font-semibold">Where it shows</h2>
        <div className="flex flex-col gap-1">
          {(Object.keys(SURFACES) as Surface[]).map((s) => (
            <label key={s} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={surfaces.has(s)}
                onChange={() => {
                  const next = new Set(surfaces);
                  if (next.has(s)) next.delete(s);
                  else next.add(s);
                  setSurfaces(next);
                }}
              />
              <SurfaceBadge surface={s} />
            </label>
          ))}
          <label className="mt-2 flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={changedOnly}
              onChange={() => setChangedOnly(!changedOnly)}
            />
            Changed only
          </label>
        </div>
      </aside>

      <section className="min-w-0 flex-1">
        <div className="border-border-strong bg-surface mb-4 flex items-center gap-2 rounded-md border px-3">
          <Search className="text-text-muted size-4" aria-hidden />
          <input
            className="min-h-11 flex-1 bg-transparent outline-none"
            placeholder="Find text in every module, by words or key"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <p className="text-text-muted mb-2 text-sm">{rows.length} texts</p>
        <table className="bg-surface border-border w-full border-collapse rounded-lg border text-sm">
          <thead>
            <tr className="border-border text-text-muted border-b text-left">
              <th className="w-6" />
              <th className="p-2">Text</th>
              <th className="p-2">Where</th>
              <th className="p-2">Key</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => {
              const isOpen = open === e.key;
              const changed = e.key in overrides;
              return (
                <Fragment key={e.key}>
                  <tr
                    className={`border-border hover:bg-bg cursor-pointer border-b align-top ${changed ? "bg-warning-subtle/50" : ""}`}
                    onClick={() => setOpen(isOpen ? null : e.key)}
                  >
                    <td className="p-2">
                      {isOpen ? (
                        <ChevronDown className="size-4" aria-hidden />
                      ) : (
                        <ChevronRight className="size-4" aria-hidden />
                      )}
                    </td>
                    <td className="p-2">
                      {currentText(e, overrides)}
                      {changed && (
                        <div className="text-text-muted text-xs line-through">{e.english}</div>
                      )}
                    </td>
                    <td className="p-2">
                      <SurfaceBadge surface={e.surface} />
                    </td>
                    <td className="text-text-muted p-2 font-mono text-xs break-all">{e.key}</td>
                  </tr>
                  {isOpen && (
                    <tr className="border-border bg-bg border-b">
                      <td />
                      <td colSpan={3} className="p-3">
                        <div className="grid grid-cols-[2fr_1fr] gap-6">
                          <EditBox key={e.key} entry={e} />
                          <div className="text-xs">
                            <div className="text-text-muted mb-1 font-semibold">Used in</div>
                            {e.uses.length === 0 && (
                              <div>
                                Not found in source. The key is built in code, e.g. a measurement
                                name from its id.
                              </div>
                            )}
                            {e.uses.map((u) => (
                              <div key={`${u.file}:${u.line}`} className="mb-1">
                                <span className="font-semibold">{u.component}</span>{" "}
                                <SurfaceBadge surface={u.surface} />
                                <div className="text-text-muted font-mono break-all">
                                  {u.file}:{u.line}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
