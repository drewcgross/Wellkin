import type { CapabilityClient, CapabilityFailure, Result } from "@wellkin/core";
import { createContext, type ReactNode, useContext } from "react";
import type { Capabilities } from "./capabilities.gen.ts";

export type WellkinClient = CapabilityClient<Capabilities>;

const ClientContext = createContext<WellkinClient | null>(null);

/**
 * Supplies the app's one client to every page below it, including wellness modules' pages, which
 * cannot import the SPA. The SPA creates the client (with its dev-user policy) and passes it here.
 */
export function ClientProvider({
  client,
  children,
}: {
  client: WellkinClient;
  children: ReactNode;
}) {
  return <ClientContext value={client}>{children}</ClientContext>;
}

/** The client from the nearest `ClientProvider`. Throws outside one: a page cannot call the API. */
export function useClient(): WellkinClient {
  const client = useContext(ClientContext);
  if (!client) throw new Error("useClient needs a ClientProvider above it");
  return client;
}

/** A failure Result, thrown so TanStack Query puts the query in its error state. */
export class FailedResult extends Error {
  override readonly name = "FailedResult";
  readonly failure: CapabilityFailure;

  constructor(failure: CapabilityFailure) {
    super(failure.message);
    this.failure = failure;
  }
}

/** The value of an ok Result; a failure throws `FailedResult`. */
export async function valueOf<T>(result: Promise<Result<T>>): Promise<T> {
  const settled = await result;
  if (!settled.ok) throw new FailedResult(settled.error);
  return settled.value;
}
