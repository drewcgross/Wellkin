import { describe, expect, test } from "vitest";
import { createAccountTestKit } from "./testing/account-test-kit.ts";

const kit = await createAccountTestKit();

describe("an account's username and email", () => {
  test("a username another user has, in another case, is refused", async () => {
    await kit.createUserWithAccount({ username: "Grace" });

    await expect(kit.createUserWithAccount({ username: "grace" })).rejects.toMatchObject({
      cause: { constraint: "account_username_unique" },
    });
  });

  test("an email another user has, in another case, is refused", async () => {
    await kit.createUserWithAccount({ email: "ada@example.com" });

    await expect(kit.createUserWithAccount({ email: "ADA@example.com" })).rejects.toMatchObject({
      cause: { constraint: "account_email_unique" },
    });
  });

  test.each([
    ["too short", "ab"],
    ["too long", "a".repeat(33)],
    ["outside a–z 0–9 . _ -", "ada lovelace"],
  ])("a username %s is refused", async (_, username) => {
    await expect(kit.createUserWithAccount({ username })).rejects.toMatchObject({
      name: "ZodError",
      issues: [expect.objectContaining({ path: ["username"] })],
    });
  });

  test("an email without a domain is refused", async () => {
    await expect(kit.createUserWithAccount({ email: "ada@localhost" })).rejects.toMatchObject({
      name: "ZodError",
      issues: [expect.objectContaining({ path: ["email"] })],
    });
  });

  test("a name over 100 characters is refused", async () => {
    await expect(kit.createUserWithAccount({ firstName: "A".repeat(101) })).rejects.toMatchObject({
      name: "ZodError",
      issues: [expect.objectContaining({ path: ["firstName"] })],
    });
  });
});
