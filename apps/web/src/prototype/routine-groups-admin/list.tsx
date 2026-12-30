/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). The Routine groups tab: a table, or stacked rows on a phone. The whole row
// opens the group; its name is the button.
import { Button, PageLoad } from "@wellkin/core/web";
import { useLayoutEffect } from "react";
import { useNavigate } from "react-router";
import type { Group } from "./data.ts";
import { byName, explain, hasMissing, listRow } from "./derive.ts";
import { groupPath, scroller, useStore } from "./store.tsx";
import { useWidth } from "./text.tsx";
import { Explanation, Icon, Thumbs } from "./ui.tsx";

type Row = ReturnType<typeof listRow>;

function Routines({ g, row }: { g: Group; row: Row }) {
  return (
    <>
      {row.figures.length > 0 && (
        <span className="fgs">
          {row.figures.map((r) => (
            <Thumbs key={r.id} r={r} w={30} h={72} gap={4} />
          ))}
          {row.more && <span className="fs">{row.more}</span>}
        </span>
      )}
      <span className="fs nmr">
        {row.names}
        {hasMissing(row.routines) && (
          <Explanation label={`Muscle information for ${g.name}`}>
            {explain(row.routines)}
          </Explanation>
        )}
      </span>
    </>
  );
}

function Seen({ g, row }: { g: Group; row: Row }) {
  return (
    <>
      {g.ret ? (
        <span className="b2">Retired</span>
      ) : row.v.visible ? (
        <span className="b2">Visible</span>
      ) : (
        <span className="b2 hid">
          <Icon name="hidden" size={16} />
          Hidden
        </span>
      )}
      {row.v.why && <span className="fs bl">{row.v.why}</span>}
    </>
  );
}

export function GroupList() {
  const { groups, load, reload, back } = useStore();
  const { phone, small } = useWidth();
  const navigate = useNavigate();
  // Back returns to the same place in the list, on the group that was open.
  useLayoutEffect(() => {
    const was = back.current;
    if (!was) return;
    back.current = null;
    const row = document.getElementById(`g-${was.id}`);
    const box = scroller(row);
    if (box) box.scrollTop = was.top;
    row?.focus({ preventScroll: true });
  }, [back]);
  const open = (id: string) => {
    back.current = { id, top: document.getElementById("main")?.scrollTop ?? 0 };
    void navigate(groupPath(id));
  };
  if (load) {
    return (
      <div className="listing">
        <PageLoad query={{ status: load, refetch: reload }}>{() => null}</PageLoad>
      </div>
    );
  }
  const rows = [...groups].sort(byName).map((g) => ({ g, row: listRow(g, small ? 2 : 4) }));
  const name = (g: Group) => (
    <button type="button" className="nmb" id={`g-${g.id}`} onClick={() => open(g.id)}>
      {g.name}
    </button>
  );
  return (
    <div className="cq listing">
      <div className="ph">
        <div className="pht">
          <h2 className="h2">Routine groups</h2>
          <p className="mu">Manage Wellkin routines designed to be used together.</p>
        </div>
        <Button onClick={() => void navigate(groupPath("new"))}>
          <Icon name="plus" />
          New group
        </Button>
      </div>
      {rows.length === 0 ? (
        <div className="card none">
          <p className="b">No groups yet</p>
          <p className="mu">
            A group puts Wellkin’s routines together under one name, such as “Three-day full body”.
            Users see it once it has at least 2 ready routines.
          </p>
        </div>
      ) : phone ? (
        <ul className="card list">
          {rows.map(({ g, row }) => (
            <li key={g.id} className="gr">
              <span className="gm" style={{ gap: 4 }}>
                {name(g)}
                <span className="fs">{row.meta}</span>
                <span style={{ padding: "4px 0" }}>
                  <Routines g={g} row={row} />
                </span>
                <span>
                  <Seen g={g} row={row} />
                </span>
              </span>
              <span className="cv">
                <Icon name="chevronRight" />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="card tw">
          <table className="gt">
            <caption className="sr-only">Routine groups</caption>
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Routines</th>
                <th scope="col">User visibility</th>
                <th scope="col">
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ g, row }) => (
                <tr key={g.id} className="gtr">
                  <th scope="row">
                    {name(g)}
                    <span className="fs bl">{row.meta}</span>
                  </th>
                  <td>
                    <Routines g={g} row={row} />
                  </td>
                  <td className="see">
                    <Seen g={g} row={row} />
                  </td>
                  <td className="cv">
                    <Icon name="chevronRight" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
