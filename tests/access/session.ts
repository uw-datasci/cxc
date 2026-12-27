import type { TestUser } from "./database";

type Session = { user: { id: string; email: string; name: string; emailVerified: boolean } };

let session: Session | null = null;

/** Who the app thinks is signed in. Their role still comes from the database. */
export function signIn(user: TestUser | null, { emailVerified = true } = {}): void {
  session = user && {
    user: { id: user.id, email: user.email, name: user.name, emailVerified },
  };
}

/** Stand-in for `auth` in lib/auth/server.ts. */
export const testAuth = { getSession: async () => ({ data: session }) };
