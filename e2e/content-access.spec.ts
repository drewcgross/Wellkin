import { expect, test } from "@playwright/test";
import { PersonaKey, personaUserId } from "@wellkin/dev-seed";
import { E2E_API_PORT } from "./stack.ts";

// The Content Studio's menu and pages are hidden from other users, but that protects nothing:
// each content capability refuses them itself, whoever calls it.
const listOwners = `http://localhost:${E2E_API_PORT}/api/capabilities/system/content/listOwners`;
const as = (persona: PersonaKey) => ({ "X-Wellkin-Dev-User": personaUserId(persona) });

test("a user who isn't an administrator calling a content capability directly is refused", async ({
  request,
}) => {
  const refused = await request.post(listOwners, { data: {}, headers: as(PersonaKey.Sparse) });
  expect(refused.status()).toBe(403);
  expect(await refused.json()).toMatchObject({ ok: false, error: { code: "forbidden" } });

  const allowed = await request.post(listOwners, { data: {}, headers: as(PersonaKey.Admin) });
  expect(allowed.status()).toBe(200);
  expect(await allowed.json()).toMatchObject({ ok: true });
});
