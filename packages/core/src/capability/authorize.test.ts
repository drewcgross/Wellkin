import { describe, expect, test } from "vitest";
import { authorize } from "./authorize.ts";
import type { Principal, Subject } from "./capability.ts";

const alice = "019ca8bb-b5c0-7000-8000-000000000001";
const bob = "019ca8bb-b5c0-7000-8000-000000000002";
const onUser = (userId: string): Subject => ({ kind: "user", userId });
const global: Subject = { kind: "global" };
const as = (kind: Principal["kind"], id = alice): Principal => ({ kind, id });
const plain = { administrator: false };
const granted = { administrator: true };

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
    expect(authorize(principal, subject, { scope }, plain).allowed).toBe(allowed);
  });
});

describe("authorize (capabilities that need an administrator)", () => {
  const administration = { scope: "global", requiresAdministrator: true } as const;

  test.each([
    ["an administrator", as("user"), granted, true],
    ["a user without a grant", as("user"), plain, false],
    ["an agent, even one reported as granted", as("agent", "agent-1"), granted, false],
    ["system", as("system", "system"), plain, true],
  ] as const)("%s → allowed: %s", (_, principal, standing, allowed) => {
    expect(authorize(principal, global, administration, standing).allowed).toBe(allowed);
  });

  test("an administrator still acts only on their own wellness data", () => {
    expect(authorize(as("user"), onUser(bob), { scope: "user" }, granted).allowed).toBe(false);
  });

  test("an administrator gets no other global capability", () => {
    expect(authorize(as("user"), global, { scope: "global" }, granted).allowed).toBe(false);
  });
});
