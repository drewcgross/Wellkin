export const AuthMode = { Dev: "dev" } as const;
export type AuthMode = (typeof AuthMode)[keyof typeof AuthMode];

export interface AuthEnv {
  WELLKIN_AUTH?: string | undefined;
  NODE_ENV?: string | undefined;
}

/**
 * Picks how principals are resolved, failing startup rather than ever serving production
 * with dev auth or with no auth. v1 has no real auth, so dev is the only mode (ADR 0003
 * amendment).
 */
export function authModeFrom(env: AuthEnv): AuthMode {
  if (env.WELLKIN_AUTH === AuthMode.Dev) {
    if (env.NODE_ENV === "production") {
      throw new Error("WELLKIN_AUTH=dev is refused when NODE_ENV=production");
    }
    return AuthMode.Dev;
  }
  throw new Error(
    "No real auth is available; set WELLKIN_AUTH=dev outside production. Refusing to start.",
  );
}
