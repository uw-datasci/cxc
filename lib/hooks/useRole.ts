"use client";

import { useEffect, useState } from "react";

import { fetchMyRole } from "@/lib/api/me";
import type { Role } from "@/lib/auth/roles";

/** The signed-in user's role, for display only (e.g. menu links). Pages enforce access. */
export function useRole(userId: string | null | undefined): Role | null {
  const [role, setRole] = useState<{ userId: string; role: Role | null } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    fetchMyRole()
      .catch(() => null)
      .then((next) => {
        if (!cancelled) setRole({ userId, role: next });
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  return role && role.userId === userId ? role.role : null;
}
