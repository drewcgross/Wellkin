import { useQuery, useQueryErrorResetBoundary } from "@tanstack/react-query";
import { DashboardCardFrame, PageLoad, useText, type WebModule } from "@wellkin/core/web";
import { webModules } from "../../modules.ts";
import { currentUserQuery } from "../user-query.ts";

export interface HomeProps {
  /** The registered modules; stories pass their own. */
  modules?: readonly WebModule[];
}

/**
 * The greeting, then every module's dashboard cards in registry order and, within a module, its
 * own order. Core frames each card, so one failing or dark module never breaks Home.
 */
export function Home({ modules = webModules }: HomeProps) {
  const text = useText();
  const user = useQuery(currentUserQuery());
  // Try again on a card clears its failed queries' errors, so they fetch afresh.
  const { reset } = useQueryErrorResetBoundary();
  const cards = modules.flatMap((module) =>
    (module.cards ?? []).map((card) => ({ key: `${module.id}.${card.id}`, ...card })),
  );

  return (
    <div className="max-w-3xl">
      <PageLoad query={user}>
        {({ id, displayName }) => (
          <div className="flex flex-col gap-6">
            <h1 className="text-3xl">
              {text({ key: "core.home.greeting", values: { displayName } })}
            </h1>
            {cards.map(({ key, title, component: Card }) => (
              <DashboardCardFrame key={key} title={text({ key: title })} onReset={reset}>
                <Card userId={id} />
              </DashboardCardFrame>
            ))}
          </div>
        )}
      </PageLoad>
    </div>
  );
}
