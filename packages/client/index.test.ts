import { expect, test } from "vitest";
import { createClient } from "./index.ts";

const USER_ID = "0190a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b";

interface Sent {
  url: string;
  method: string | undefined;
  headers: Headers;
  body: unknown;
}

function stubFetch(status: number, body: unknown) {
  const sent: Sent[] = [];
  const fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    sent.push({
      url: input instanceof Request ? input.url : input.toString(),
      method: init?.method,
      headers: new Headers(init?.headers),
      body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
    });
    return Response.json(body, { status });
  };
  return { fetch, sent };
}

const badGateway = async () => new Response("<html>Bad gateway</html>", { status: 502 });

const networkDown = async () => {
  throw new TypeError("Failed to fetch");
};

/** Never answers; rejects with the signal's reason once the call is aborted. */
const hangUntilAborted = (_input: RequestInfo | URL, init?: RequestInit) =>
  new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
  });

function storageWith(devUser: string | null) {
  return { getItem: (key: string) => (key === "wellkin.devUser" ? devUser : null) };
}

test("a call posts its input to the capability's route and returns the ok Result", async () => {
  const { fetch, sent } = stubFetch(200, {
    ok: true,
    value: { unitSystem: "imperial", timeZone: "Pacific/Auckland", version: 1 },
  });
  const client = createClient({ fetch });

  const result = await client.invoke("core.prefs.get", {});

  expect(result).toEqual({
    ok: true,
    value: { unitSystem: "imperial", timeZone: "Pacific/Auckland", version: 1 },
  });
  expect(sent).toHaveLength(1);
  expect(sent[0]?.url).toBe("/api/capabilities/core/prefs/get");
  expect(sent[0]?.method).toBe("POST");
  expect(sent[0]?.headers.get("content-type")).toBe("application/json");
  expect(sent[0]?.body).toEqual({});
});

test("a non-2xx response resolves to its failure Result instead of throwing", async () => {
  const failure = {
    ok: false,
    error: { code: "unauthenticated", message: "No principal" },
  };
  const { fetch } = stubFetch(401, failure);

  const result = await createClient({ fetch }).invoke("core.prefs.get", {});

  expect(result).toEqual(failure);
});

test("in dev, the stored dev user is sent on every call, read at call time", async () => {
  const { fetch, sent } = stubFetch(200, { ok: true, value: {} });
  let stored: string | null = null;
  const client = createClient({ fetch, devUserStorage: { getItem: () => stored } });

  await client.invoke("core.prefs.get", {});
  stored = USER_ID;
  await client.invoke("core.prefs.get", {});

  expect(sent[0]?.headers.has("x-wellkin-dev-user")).toBe(false);
  expect(sent[1]?.headers.get("x-wellkin-dev-user")).toBe(USER_ID);
});

test("the dev user is read from the wellkin.devUser storage key", async () => {
  const { fetch, sent } = stubFetch(200, { ok: true, value: {} });

  await createClient({ fetch, devUserStorage: storageWith(USER_ID) }).invoke("core.prefs.get", {});

  expect(sent[0]?.headers.get("x-wellkin-dev-user")).toBe(USER_ID);
});

test("a correlation id is sent when given and omitted otherwise", async () => {
  const { fetch, sent } = stubFetch(200, { ok: true, value: {} });
  const client = createClient({ fetch });

  await client.invoke("core.prefs.get", {}, { correlationId: "quick-log-42" });
  await client.invoke("core.prefs.get", {});

  expect(sent[0]?.headers.get("x-correlation-id")).toBe("quick-log-42");
  expect(sent[1]?.headers.has("x-correlation-id")).toBe(false);
});

test("a response that is not a Result envelope becomes an unavailable failure", async () => {
  const result = await createClient({ fetch: badGateway }).invoke("core.prefs.get", {});

  expect(result).toMatchObject({ ok: false, error: { code: "unavailable" } });
});

test("a network failure becomes an unavailable failure", async () => {
  const result = await createClient({ fetch: networkDown }).invoke("core.prefs.get", {});

  expect(result).toMatchObject({ ok: false, error: { code: "unavailable" } });
});

test("a call the caller cancels rejects, so query cancellation is not mistaken for a failure", async () => {
  const controller = new AbortController();
  const call = createClient({ fetch: hangUntilAborted }).invoke(
    "core.prefs.get",
    {},
    { signal: controller.signal },
  );
  controller.abort();

  await expect(call).rejects.toMatchObject({ name: "AbortError" });
});

test("a call that outlives its time bound becomes an unavailable failure", async () => {
  const result = await createClient({ fetch: hangUntilAborted, timeoutMs: 1 }).invoke(
    "core.prefs.get",
    {},
  );

  expect(result).toMatchObject({ ok: false, error: { code: "unavailable" } });
});

test("a metric's values are read through the capability core.metrics.list names for it", async () => {
  const points = [{ takenAt: "2026-03-01T09:30:00.000Z", value: { value: 82.4, unit: "kg" } }];
  const { fetch, sent } = stubFetch(200, { ok: true, value: points });

  const result = await createClient({ fetch }).invokeMetricValues(
    "modules.biometrics.metricValues",
    { metricId: "modules.biometrics.weight", last: 1 },
  );

  expect(result).toEqual({ ok: true, value: points });
  expect(sent[0]?.url).toBe("/api/capabilities/modules/biometrics/metricValues");
  expect(sent[0]?.body).toEqual({ metricId: "modules.biometrics.weight", last: 1 });
});

test("a metric-values capability this client was not generated with is unavailable", async () => {
  const { fetch, sent } = stubFetch(200, { ok: true, value: [] });

  const result = await createClient({ fetch }).invokeMetricValues("modules.sleep.metricValues", {
    metricId: "modules.sleep.duration",
  });

  expect(result).toMatchObject({ ok: false, error: { code: "unavailable" } });
  expect(sent).toHaveLength(0);
});
