import type { Role } from "@/lib/auth/roles";

export interface AuthContext {
  userId: string;
  email: string;
  name: string | null;
  emailVerified: boolean;
  role: Role;
}
