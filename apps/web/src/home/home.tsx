import { useQuery } from "@tanstack/react-query";
import { PageLoad, useText } from "@wellkin/core/web";
import { currentUserQuery } from "../user-query.ts";

export function Home() {
  const text = useText();
  const user = useQuery(currentUserQuery());

  return (
    <div className="max-w-3xl">
      <PageLoad query={user}>
        {({ displayName }) => (
          <h1 className="text-3xl">
            {text({ key: "core.home.greeting", values: { displayName } })}
          </h1>
        )}
      </PageLoad>
    </div>
  );
}
