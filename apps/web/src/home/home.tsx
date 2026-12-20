import { useQuery, useQueryErrorResetBoundary } from "@tanstack/react-query";
import {
  Dashboard,
  DashboardCardFrame,
  DashboardCards,
  PageLoad,
  type PageQuery,
  TextLink,
  useText,
  type WebModule,
} from "@wellkin/core/web";
import { webModules } from "../../modules.ts";
import { personalDetailsQuery } from "../personal-details-query.ts";
import { currentUserQuery } from "../user-query.ts";

export interface HomeProps {
  /** The registered modules; stories pass their own. */
  modules?: readonly WebModule[];
}

/**
 * The user, with the short name that greets them once their personal details have answered: null
 * when they gave none, or when `system.account` is dark or fails, so the greeting is "Hello".
 */
function useGreeted(): PageQuery<{ id: string; name: string | null }> {
  const user = useQuery(currentUserQuery());
  const details = useQuery(personalDetailsQuery());
  if (user.status === "success" && details.status !== "pending") {
    const name = details.status === "success" ? details.data.shortName : null;
    return { status: "success", data: { id: user.data.id, name }, refetch: user.refetch };
  }
  return { status: user.status === "error" ? "error" : "pending", refetch: user.refetch };
}

/**
 * Home, a dashboard: the greeting, then every module's dashboard cards in registry order and,
 * within a module, its own order, two to a row where there is room, each sized to its content. A
 * card summarising a collection has its View all link beside its heading. Core frames each card, so
 * one failing or dark module never breaks Home.
 */
export function Home({ modules = webModules }: HomeProps) {
  const text = useText();
  const user = useGreeted();
  // Try again on a card clears its failed queries' errors, so they fetch afresh.
  const { reset } = useQueryErrorResetBoundary();
  const cards = modules.flatMap((module) =>
    (module.cards ?? []).map((card) => ({ key: `${module.id}.${card.id}`, ...card })),
  );

  return (
    <PageLoad query={user}>
      {({ id, name }) => (
        <Dashboard>
          <h1 className="text-3xl">
            {name === null
              ? text({ key: "core.home.greetingNoName" })
              : text({ key: "core.home.greeting", values: { name } })}
          </h1>
          {/* Two to a row: the cards hold charts and two-sided rows. */}
          {cards.length > 0 && (
            <DashboardCards columns={2}>
              {cards.map(({ key, title, viewAll, component: Card }) => (
                <li key={key}>
                  <DashboardCardFrame
                    title={text({ key: title })}
                    aside={
                      viewAll && (
                        <TextLink to={viewAll.path} chevron>
                          {text({ key: viewAll.label })}
                        </TextLink>
                      )
                    }
                    onReset={reset}
                  >
                    <Card userId={id} />
                  </DashboardCardFrame>
                </li>
              ))}
            </DashboardCards>
          )}
        </Dashboard>
      )}
    </PageLoad>
  );
}
