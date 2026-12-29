"use server";

import { revalidatePath } from "next/cache";

import { requireStaffPage } from "@/lib/staff/guard";
import { peopleService } from "@/server/people/people.service";
import type { ChangeRoleResult, InviteResult, RoleFormState } from "@/types/people";

const REFUSAL: Record<Extract<ChangeRoleResult, { ok: false }>["reason"], string> = {
  self: "You can't change your own role.",
  forbidden: "Only a superadmin can make or remove organizers.",
  unknown_role: "That role doesn't exist.",
  not_found: "That account no longer exists.",
};

const INVITE_REFUSAL: Record<Extract<InviteResult, { ok: false }>["reason"], string> = {
  invalid_email: "Enter a valid email address.",
  unknown_role: "Pick a role to invite them as.",
  forbidden: "Only a superadmin can invite organizers.",
  has_account: "They already have an account. Find them in the list and change their role.",
};

/** Role change from the People page. `PeopleService` applies the rank rule. */
export async function changeRoleAction(
  _previous: RoleFormState,
  formData: FormData
): Promise<RoleFormState> {
  const auth = await requireStaffPage("/admin/people");
  const result = await peopleService.changeRole(
    auth,
    String(formData.get("userId") ?? ""),
    formData.get("role")
  );
  if (!result.ok) return { status: "error", message: REFUSAL[result.reason] };

  revalidatePath("/admin/people");
  return { status: "saved" };
}

/** Invite by email from the People page; the role applies once they sign up and verify. */
export async function inviteAction(
  _previous: RoleFormState,
  formData: FormData
): Promise<RoleFormState> {
  const auth = await requireStaffPage("/admin/people");
  const result = await peopleService.invite(auth, formData.get("email"), formData.get("role"));
  if (!result.ok) return { status: "error", message: INVITE_REFUSAL[result.reason] };

  revalidatePath("/admin/people");
  return result.emailed
    ? { status: "saved", message: "Invite sent." }
    : {
        status: "saved",
        message: "Invite saved, but the email didn't send. Ask them to sign up.",
      };
}

export async function revokeInviteAction(formData: FormData): Promise<void> {
  const auth = await requireStaffPage("/admin/people");
  await peopleService.revokeInvite(auth, String(formData.get("email") ?? ""));
  revalidatePath("/admin/people");
}
