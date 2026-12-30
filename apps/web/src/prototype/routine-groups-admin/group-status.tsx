/* oxlint-disable -- PROTOTYPE (#331): throwaway, never merged. */
// PROTOTYPE (#331). Whether users see the group, and why.
import type { statusOf } from "./derive.ts";
import { Icon, SUCCESS } from "./ui.tsx";

export function GroupStatus({
  status,
  onReview,
}: {
  status: ReturnType<typeof statusOf>;
  onReview: (id: string) => void;
}) {
  return (
    <div className="vz" role="status">
      <div className="vs one">
        <Icon name={status.ok ? "ok" : "info"} color={status.ok ? SUCCESS : "currentColor"} />
        <div>
          <p className="b">{status.title}</p>
          <p className="mu">{status.detail}</p>
          {status.notReady.length > 0 && (
            <div className="ac2">
              {status.notReady.map((r) => (
                <button key={r.id} type="button" className="lk" onClick={() => onReview(r.id)}>
                  {status.notReady.length > 1 ? `Review ${r.name}` : "Review routine"}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
