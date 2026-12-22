import { describe, expect, test } from "vitest";
import { z } from "zod";
import { createTestContext } from "../../testing.ts";
import { grantAdministrator } from "../administrator/administrator-grant.ts";
import {
  DEFAULT_BODY_LIMIT,
  defineCapability,
  UPLOAD_BODY_LIMIT,
} from "../capability/capability.ts";
import { CapabilityError, ErrorCode } from "../capability/result.ts";

let ran = 0;

const failsWith = defineCapability({
  id: "test.http.failsWith",
  kind: "query",
  description: "Fails with the contract code it is given.",
  input: z.strictObject({ code: z.enum(ErrorCode) }),
  output: z.object({}),
  handler: (_ctx, input) => Promise.reject(new CapabilityError(input.code, "As requested")),
});

const explodes = defineCapability({
  id: "test.http.explodes",
  kind: "query",
  description: "Throws an unexpected error.",
  input: z.object({}),
  output: z.object({}),
  handler: () => Promise.reject(new Error("boom")),
});

const counts = defineCapability({
  id: "test.http.counts",
  kind: "query",
  description: "Counts how often it runs.",
  input: z.object({}),
  output: z.object({}),
  handler: () => {
    ran += 1;
    return Promise.resolve({});
  },
});

const globalOnly = defineCapability({
  id: "test.http.globalOnly",
  kind: "query",
  scope: "global",
  description: "A global capability, denied to user principals.",
  input: z.object({}),
  output: z.object({}),
  handler: () => Promise.resolve({}),
});

const administration = defineCapability({
  id: "test.http.administration",
  kind: "query",
  scope: "global",
  requiresAdministrator: true,
  description: "A global capability for administrators.",
  input: z.object({}),
  output: z.object({ used: z.literal(true) }),
  handler: () => Promise.resolve({ used: true as const }),
});

const takesText = { text: z.string() };

const echoes = defineCapability({
  id: "test.http.echoes",
  kind: "query",
  description: "Answers how long the text it was sent is.",
  input: z.strictObject(takesText),
  output: z.object({ length: z.number() }),
  handler: (_ctx, input) => Promise.resolve({ length: input.text.length }),
});

const uploads = defineCapability({
  id: "test.http.uploads",
  kind: "command",
  description: "Takes a large body, as an upload does.",
  bodyLimit: UPLOAD_BODY_LIMIT,
  input: z.strictObject(takesText),
  output: z.object({ length: z.number() }),
  handler: (_ctx, input) => Promise.resolve({ length: input.text.length }),
});

const ctx = await createTestContext({
  capabilities: [failsWith, explodes, counts, globalOnly, administration, echoes, uploads],
});

function post(path: string, body: unknown, headers: Record<string, string> = {}) {
  return ctx.app.request(path, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

async function asNewUser() {
  const user = await ctx.createUser();
  return { user, headers: { "x-wellkin-dev-user": user.id } };
}

/** The body of `{"text":"…"}` with `size` bytes in all. */
const bodyOfSize = (size: number) => JSON.stringify({ text: "x".repeat(size - 11) });

describe("HTTP transport", () => {
  test("serves a capability at its slashed path with the Result envelope", async () => {
    const user = await ctx.createUser({ unitSystem: "imperial", timeZone: "Pacific/Auckland" });

    const response = await post(
      "/api/capabilities/core/prefs/get",
      {},
      { "x-wellkin-dev-user": user.id },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      ok: true,
      value: { unitSystem: "imperial", timeZone: "Pacific/Auckland", version: 1 },
    });
  });

  test.each([
    ["invalid_input", 400],
    ["unauthenticated", 401],
    ["forbidden", 403],
    ["not_found", 404],
    ["conflict", 409],
    ["rule_violation", 422],
    ["unavailable", 503],
  ] as const)("a %s failure answers %i with the full envelope", async (code, status) => {
    const { headers } = await asNewUser();

    const response = await post("/api/capabilities/test/http/failsWith", { code }, headers);

    expect(response.status).toBe(status);
    expect(await response.json()).toEqual({
      ok: false,
      error: { code, message: "As requested" },
    });
  });

  test("an unexpected error answers 500 internal", async () => {
    const { headers } = await asNewUser();

    const response = await post("/api/capabilities/test/http/explodes", {}, headers);

    expect(response.status).toBe(500);
    expect(await response.json()).toMatchObject({ ok: false, error: { code: "internal" } });
  });

  test("a malformed JSON body answers 400 invalid_input", async () => {
    const { headers } = await asNewUser();

    const response = await post("/api/capabilities/core/prefs/get", "{not json", headers);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  test("a body over the default limit answers 413 invalid_input before the capability runs", async () => {
    const { headers } = await asNewUser();

    const fits = await post(
      "/api/capabilities/test/http/echoes",
      bodyOfSize(DEFAULT_BODY_LIMIT),
      headers,
    );
    const over = await post(
      "/api/capabilities/test/http/echoes",
      bodyOfSize(DEFAULT_BODY_LIMIT + 1),
      headers,
    );

    expect(fits.status).toBe(200);
    expect(over.status).toBe(413);
    expect(await over.json()).toMatchObject({ ok: false, error: { code: "invalid_input" } });
  });

  test("a body with no stated length is limited as it arrives", async () => {
    const { headers } = await asNewUser();
    const body = new Blob([bodyOfSize(DEFAULT_BODY_LIMIT + 1)]).stream();

    const response = await ctx.app.request("/api/capabilities/test/http/echoes", {
      method: "POST",
      headers: { "content-type": "application/json", ...headers },
      body,
      duplex: "half",
    } as RequestInit);

    expect(response.status).toBe(413);
  });

  test("a capability that takes uploads accepts a larger body, up to its own limit", async () => {
    const { headers } = await asNewUser();

    const large = await post(
      "/api/capabilities/test/http/uploads",
      bodyOfSize(DEFAULT_BODY_LIMIT * 2),
      headers,
    );
    const over = await post(
      "/api/capabilities/test/http/uploads",
      bodyOfSize(UPLOAD_BODY_LIMIT + 1),
      headers,
    );

    expect(large.status).toBe(200);
    expect(over.status).toBe(413);
  });

  test("an unknown capability path takes no more than the default limit", async () => {
    const { headers } = await asNewUser();

    const response = await post(
      "/api/capabilities/core/prefs/nope",
      bodyOfSize(DEFAULT_BODY_LIMIT + 1),
      headers,
    );

    expect(response.status).toBe(413);
  });

  test("a user calling a global capability answers 403 forbidden", async () => {
    const { headers } = await asNewUser();

    const response = await post("/api/capabilities/test/http/globalOnly", {}, headers);

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ ok: false, error: { code: "forbidden" } });
  });

  test("an administrator calling a global administrator capability gets its value", async () => {
    const { user, headers } = await asNewUser();
    await grantAdministrator(ctx.db, ctx, {
      userId: user.id,
      grantedBy: { kind: "system", id: "operator" },
    });

    const response = await post("/api/capabilities/test/http/administration", {}, headers);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, value: { used: true } });
  });

  test("an unknown capability path answers 503 unavailable", async () => {
    const { headers } = await asNewUser();

    const response = await post("/api/capabilities/core/prefs/nope", {}, headers);

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({ ok: false, error: { code: "unavailable" } });
  });

  test("a path outside the capability prefix is a plain 404", async () => {
    const { headers } = await asNewUser();

    const response = await post("/api/core/prefs/get", {}, headers);

    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).not.toContain("json");
  });

  test.each([
    ["no dev user header", {}],
    ["an unknown user id", { "x-wellkin-dev-user": "019ca8bb-b5c0-7fff-8fff-ffffffffffff" }],
    ["a malformed user id", { "x-wellkin-dev-user": "not-a-uuid" }],
  ])("%s answers 401 unauthenticated before the capability runs", async (_, headers) => {
    const before = ran;

    const response = await post("/api/capabilities/test/http/counts", {}, headers);

    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({
      ok: false,
      error: { code: "unauthenticated" },
    });
    expect(ran).toBe(before);
  });

  test("honours the caller's correlation id and returns both tracing ids", async () => {
    const { headers } = await asNewUser();

    const response = await post(
      "/api/capabilities/core/prefs/get",
      {},
      {
        ...headers,
        "x-correlation-id": "save-click-42",
      },
    );

    expect(response.headers.get("x-correlation-id")).toBe("save-click-42");
    expect(response.headers.get("x-invocation-id")).toMatch(/^[0-9a-f-]{36}$/);
  });

  test("generates a correlation id when the caller's is absent or malformed", async () => {
    const { headers } = await asNewUser();

    const absent = await post("/api/capabilities/core/prefs/get", {}, headers);
    const malformed = await post(
      "/api/capabilities/core/prefs/get",
      {},
      {
        ...headers,
        "x-correlation-id": "has spaces\tand tabs",
      },
    );

    const ids = [absent, malformed].map((r) => r.headers.get("x-correlation-id"));
    expect(ids.every((id) => /^[0-9a-f-]{36}$/.test(id ?? ""))).toBe(true);
    expect(ids[0]).not.toBe(ids[1]);
  });

  test("logs one structured line per invocation with the principal and both ids", async () => {
    const { user, headers } = await asNewUser();
    const before = ctx.logs.length;

    const response = await post(
      "/api/capabilities/core/prefs/get",
      {},
      {
        ...headers,
        "x-correlation-id": "corr-7",
      },
    );

    expect(ctx.logs.slice(before)).toEqual([
      {
        level: "info",
        message: "capability.invoked",
        fields: {
          capabilityId: "core.prefs.get",
          invocationId: response.headers.get("x-invocation-id"),
          correlationId: "corr-7",
          principalKind: "user",
          principalId: user.id,
          outcome: "ok",
        },
      },
    ]);
  });
});
