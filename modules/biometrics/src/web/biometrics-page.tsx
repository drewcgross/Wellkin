import { useQuery } from "@tanstack/react-query";
import { useClient } from "@wellkin/client";
import type { DescriptorOf } from "@wellkin/core";
import { PageLoad, useText } from "@wellkin/core/web";
import { Navigate, NavLink, useParams } from "react-router";
import type { BiometricsMessages } from "../../messages.ts";
import { measuresQuery } from "./measures-query.ts";

type BiometricsText = DescriptorOf<BiometricsMessages>;

/**
 * Biometrics master-detail at `/biometrics/:measure` (spec #21 "UI shell and screens"): the
 * measure list, with the selected measure's detail beside it. `/biometrics` opens the first
 * measure.
 */
export function BiometricsPage() {
  const text = useText();
  const say = (descriptor: BiometricsText) => text(descriptor);
  const selected = useParams().measure;
  const measures = useQuery(measuresQuery(useClient()));

  return (
    <PageLoad query={measures}>
      {({ items }) => {
        const [first] = items;
        if (selected === undefined && first) {
          return <Navigate to={`/biometrics/${first.id}`} replace />;
        }
        const active = items.find(({ id }) => id === selected);
        return (
          <div className="flex flex-col gap-6">
            <h1 className="text-3xl">{say({ key: "modules.biometrics.name" })}</h1>
            <div className="flex flex-wrap items-start gap-8">
              <nav aria-label={say({ key: "modules.biometrics.measures" })} className="w-56">
                <ul className="flex flex-col gap-1">
                  {items.map(({ id, nameKey }) => (
                    <li key={id}>
                      {/* Active is tint plus a bar, never colour alone (aria-current too). */}
                      <NavLink
                        to={`/biometrics/${id}`}
                        className={({ isActive }) =>
                          `relative flex rounded-md py-3 pr-3 pl-4 text-text no-underline hover:bg-selected/50 ${isActive ? "bg-selected/50 font-bold before:absolute before:inset-y-1 before:left-0 before:w-1 before:rounded-full before:bg-primary" : ""}`
                        }
                      >
                        {text({ key: nameKey })}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>
              {active && (
                <section aria-labelledby="measure-detail" className="min-w-0 flex-1">
                  <h2 id="measure-detail" className="text-2xl">
                    {text({ key: active.nameKey })}
                  </h2>
                </section>
              )}
            </div>
          </div>
        );
      }}
    </PageLoad>
  );
}
