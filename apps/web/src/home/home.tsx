import { useQuery } from "@tanstack/react-query";
import { useText } from "@wellkin/core/web";
import { currentUserQuery } from "../user-query.ts";

export function Home() {
  const text = useText();
  const user = useQuery(currentUserQuery());

  return (
    <main className="mx-auto max-w-3xl p-6">
      <h1 className="text-3xl">
        {user.data
          ? text({ key: "core.home.greeting", values: { displayName: user.data.displayName } })
          : text({ key: "core.home.welcome" })}
      </h1>
    </main>
  );
}
