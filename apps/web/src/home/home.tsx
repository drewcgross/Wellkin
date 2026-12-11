import { useQuery } from "@tanstack/react-query";
import { PageLoad, useText } from "@wellkin/core/web";
import { currentUserQuery } from "../user-query.ts";

export function Home() {
  const text = useText();
  const user = useQuery(currentUserQuery());

  return (
    <main className="mx-auto max-w-3xl p-6">
      <PageLoad query={user}>
        {({ displayName }) => (
          <h1 className="text-3xl">
            {text({ key: "core.home.greeting", values: { displayName } })}
          </h1>
        )}
      </PageLoad>
    </main>
  );
}
