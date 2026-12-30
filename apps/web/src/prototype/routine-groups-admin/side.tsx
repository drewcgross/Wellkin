/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). The routine library and a routine's preview: beside the editor on a wide page,
// in a Core Sheet on a narrow one, with the same content.
import { Button, SearchField, Sheet } from "@wellkin/core/web";
import type { Step } from "./data.ts";
import {
  bodyFills,
  by,
  byName,
  countsOf,
  gapsOf,
  libraryFacts,
  plural,
  previewFacts,
} from "./derive.ts";
import { RS } from "./data.ts";
import { t, useWidth } from "./text.tsx";
import { Bodies, Counts, GapNotes, Icon, SUCCESS, Thumbs } from "./ui.tsx";

export interface LibraryProps {
  ids: string[];
  q: string;
  onQ: (q: string) => void;
  onAdd: (id: string) => void;
  onPreview: (id: string) => void;
  onClose: () => void;
}

const find = (q: string) =>
  RS.filter((r) => r.st !== "r" && r.name.toLowerCase().includes(q.trim().toLowerCase())).sort(
    byName,
  );

const InGroup = () => (
  <>
    <Icon name="check" size={14} color={SUCCESS} />
    In this group
  </>
);

function Search({ q, onQ }: Pick<LibraryProps, "q" | "onQ">) {
  return (
    <>
      <SearchField label={t("Search routines")} value={q} onChange={onQ} />
      <p className="fs" role="status">
        {plural(find(q).length)}
      </p>
    </>
  );
}

function Found({ ids, q, onQ, onAdd, onPreview }: LibraryProps) {
  const found = find(q);
  if (!found.length) {
    return (
      <div className="nf">
        <p className="b">No routines match “{q}”.</p>
        <p className="mu">Try another name. Retired routines aren’t listed.</p>
        <Button variant="secondary" onClick={() => onQ("")}>
          Clear search
        </Button>
      </div>
    );
  }
  return (
    <ul className="list0">
      {found.map((r) => {
        const inside = ids.includes(r.id);
        return (
          <li key={r.id} className="fr">
            <Thumbs r={r} w={18} h={43} gap={3} />
            <span className="gm">
              <button
                type="button"
                className="pv"
                id={`lib-${r.id}`}
                onClick={() => onPreview(r.id)}
              >
                {r.name}
              </button>
              <span className="fs">{libraryFacts(r)}</span>
              {r.st === "n" && (
                <span className="st">
                  <strong>Not ready</strong>
                </span>
              )}
              {inside && (
                <span className="st">
                  <InGroup />
                </span>
              )}
            </span>
            {!inside && (
              <button
                type="button"
                className="nb gn"
                aria-label={`Add ${r.name}`}
                onClick={() => {
                  onAdd(r.id);
                  // The button goes with the routine's place in the group; its name stays.
                  document.getElementById(`lib-${r.id}`)?.focus();
                }}
              >
                <Icon name="plus" />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function LibraryAside(props: LibraryProps) {
  return (
    <aside aria-label="Routine library" className="card side">
      <div className="hd">
        <div className="tp">
          <h2 className="h3" id="sideh" tabIndex={-1}>
            Routine library
          </h2>
          <button
            type="button"
            className="nb"
            aria-label="Close routine library"
            onClick={props.onClose}
          >
            <Icon name="x" />
          </button>
        </div>
        <Search {...props} />
      </div>
      <div className="bd">
        <Found {...props} />
      </div>
    </aside>
  );
}

export function LibrarySheet(props: LibraryProps) {
  return (
    <Sheet
      title="Routine library"
      onClose={props.onClose}
      footer={<Button onClick={props.onClose}>Done</Button>}
    >
      <div className="libs">
        <Search {...props} />
        <Found {...props} />
      </div>
    </Sheet>
  );
}

export interface PreviewProps {
  id: string;
  ids: string[];
  fromLibrary: boolean;
  onAdd: (id: string) => void;
  onClose: () => void;
  onLibrary: () => void;
  onOpenRoutine: () => void;
}

function StepBody({ s }: { s: Omit<Step, "m"> }) {
  return (
    <>
      <span className="b2">{s.t}</span>
      {s.v.map((v) => (
        <span key={v} className="vv">
          {v}
        </span>
      ))}
      {s.f.map((f) => (
        <span key={f} className="fs">
          {f}
        </span>
      ))}
    </>
  );
}

// The steps come formatted by the routine detail screen: the full build shares its component.
function Preview({ id, onOpenRoutine }: PreviewProps) {
  const r = by(id);
  const counts = countsOf(r.p);
  return (
    <div className="preview">
      <p className="mu">{previewFacts(r)}</p>
      {r.st && (
        <div className="vs">
          <Icon name="info" />
          <div>
            <p className="b">{r.st === "n" ? "Not ready to use yet" : "Retired"}</p>
            <p className="fs">
              {r.st === "n"
                ? r.todo
                : "Users don’t see it in this group. It can’t be added to others."}
            </p>
          </div>
        </div>
      )}
      {r.desc && <p>{r.desc}</p>}
      <div className="pvf">
        <Bodies fill={bodyFills(r.p, r.also)} w={52} h={125} />
        {counts.length > 0 ? (
          <Counts counts={counts} one />
        ) : (
          <p className="mu">Muscles not specified</p>
        )}
      </div>
      <GapNotes gaps={gapsOf([r])} />
      <div>
        <p className="fs">Equipment</p>
        <p className="b2">{r.eq}</p>
      </div>
      <ol className="sp">
        {r.steps.map((s, i) => (
          <li key={i}>
            <span className="no">{s.n}</span>
            <span className="gm">
              <StepBody s={s} />
              {s.m.length > 0 && (
                <ol>
                  {s.m.map((z, j) => (
                    <li key={j}>
                      <span className="no">{z.n}</span>
                      <span className="gm">
                        <StepBody s={z} />
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </span>
          </li>
        ))}
      </ol>
      <div>
        <button type="button" className="lk" onClick={onOpenRoutine}>
          Open in Routines
          <Icon name="chevronRight" size={16} />
        </button>
      </div>
    </div>
  );
}

export function PreviewAside(props: PreviewProps) {
  const r = by(props.id);
  return (
    <aside aria-label="Routine preview" className="card side">
      <div className="hd">
        {props.fromLibrary && (
          <button type="button" className="bk2" onClick={props.onLibrary}>
            <Icon name="chevronLeft" size={16} />
            Routine library
          </button>
        )}
        <div className="tp" style={{ alignItems: "flex-start" }}>
          <h2
            className="h3"
            id="sideh"
            tabIndex={-1}
            style={{ paddingTop: 8, minWidth: 0, overflowWrap: "break-word" }}
          >
            {r.name}
          </h2>
          <button type="button" className="nb" aria-label="Close preview" onClick={props.onClose}>
            <Icon name="x" />
          </button>
        </div>
      </div>
      <div className="bd">
        <Preview {...props} />
      </div>
      <div className="ft">
        {props.ids.includes(r.id) ? (
          <p className="st">
            <InGroup />
          </p>
        ) : (
          r.st !== "r" && (
            <Button variant="secondary" onClick={() => props.onAdd(r.id)}>
              <Icon name="plus" />
              Add to group
            </Button>
          )
        )}
      </div>
    </aside>
  );
}

// From the foot of a phone's screen; between a phone and the wide page, along the right edge.
export function PreviewSheet(props: PreviewProps) {
  const { phone } = useWidth();
  const r = by(props.id);
  const footer = props.ids.includes(r.id) ? (
    <p className="st" style={{ minHeight: 44 }}>
      <InGroup />
    </p>
  ) : r.st === "r" ? undefined : (
    <Button variant="secondary" onClick={() => props.onAdd(r.id)}>
      Add to group
    </Button>
  );
  return (
    <Sheet
      placement={phone ? "bottom" : "side"}
      title={r.name}
      onClose={props.onClose}
      footer={footer}
    >
      <Preview {...props} />
    </Sheet>
  );
}
