import { describe, expect, test } from "vitest";
import { authorize } from "./authorize.ts";
import type { Principal, Subject } from "./capability.ts";

const alice = "019ca8bb-b5c0-7000-8000-000000000001";
const bob = "019ca8bb-b5c0-7000-8000-000000000002";
const onUser = (userId: string): Subject => ({ kind: "user", userId });
const global: Subject = { kind: "global" };
const as = (kind: Principal["kind"], id = alice): Principal => ({ kind, id });

describe("authorize (v1 policy)", () => {
  test.each([
    ["a user on itself", as("user"), onUser(alice), "user", true],
    ["a user on another user", as("user"), onUser(bob), "user", false],
    ["a user on global scope", as("user"), global, "global", false],
    ["an agent on its user", as("agent"), onUser(alice), "user", false],
    ["an agent on global scope", as("agent", "agent-1"), global, "global", false],
    ["system on any user", as("system", "system"), onUser(bob), "user", true],
    ["system on global scope", as("system", "system"), global, "global", true],
    ["seed on any user", as("seed", "seed"), onUser(bob), "user", true],
    [
      "system with a subject that mismatches the scope",
      as("system", "system"),
      global,
      "user",
      false,
    ],
  ] as const)("%s → allowed: %s", (_, principal, subject, scope, allowed) => {
    expect(authorize(principal, subject, { scope }).allowed).toBe(allowed);
  });
});
