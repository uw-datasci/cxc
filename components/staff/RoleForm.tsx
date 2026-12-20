"use client";

import { useActionState, useRef, useState } from "react";

import { changeRoleAction, inviteAction } from "@/app/(staff)/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ROLE_LABEL, type Role } from "@/lib/auth/roles";
import type { RoleFormState } from "@/types/people";

const IDLE: RoleFormState = { status: "idle" };

type RoleFormProps = {
  userId: string;
  name: string;
  current: Role;
  options: Role[];
};

/** Role select with Save. Granting superadmin asks for confirmation first. */
export function RoleForm({ userId, name, current, options }: RoleFormProps) {
  const [role, setRole] = useState<Role>(current);

  return (
    <RoleActionForm
      action={changeRoleAction}
      subject={name}
      needsConfirm={role === "superadmin"}
    >
      {(pending) => (
        <div className="flex items-center gap-2">
          <input type="hidden" name="userId" value={userId} />
          <Select name="role" value={role} onValueChange={(value) => setRole(value as Role)}>
            <SelectTrigger
              size="sm"
              aria-label={`Role for ${name}`}
              className="w-36 font-mono text-xs uppercase"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option} value={option} className="font-mono text-xs uppercase">
                  {ROLE_LABEL[option]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="submit"
            size="sm"
            variant="outline"
            disabled={role === current || pending}
          >
            Save
          </Button>
        </div>
      )}
    </RoleActionForm>
  );
}

type InviteFormProps = {
  options: Role[];
};

/** Invite by email for someone without an account. Inviting a superadmin asks first. */
export function InviteForm({ options }: InviteFormProps) {
  const [role, setRole] = useState<Role>(options[0]);

  return (
    <RoleActionForm
      action={inviteAction}
      subject="this person"
      needsConfirm={role === "superadmin"}
    >
      {(pending) => (
        <div className="flex max-w-xl flex-wrap gap-2">
          <Input
            type="email"
            name="email"
            required
            placeholder="name@example.com"
            aria-label="Email to invite"
            className="min-w-48 flex-1 bg-card"
          />
          <Select name="role" value={role} onValueChange={(value) => setRole(value as Role)}>
            <SelectTrigger
              aria-label="Role to invite as"
              className="w-36 font-mono text-xs uppercase"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option} value={option} className="font-mono text-xs uppercase">
                  {ROLE_LABEL[option]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button type="submit" disabled={pending}>
            Invite
          </Button>
        </div>
      )}
    </RoleActionForm>
  );
}

type RoleActionFormProps = {
  action: (previous: RoleFormState, formData: FormData) => Promise<RoleFormState>;
  subject: string;
  needsConfirm: boolean;
  children: (pending: boolean) => React.ReactNode;
};

/** Posts to `action`; when `needsConfirm`, holds the submit until the dialog is confirmed. */
function RoleActionForm({
  action: submit,
  subject,
  needsConfirm,
  children,
}: RoleActionFormProps) {
  const [state, action, pending] = useActionState(submit, IDLE);
  const [open, setOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const confirmed = useRef(false);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    if (!needsConfirm || confirmed.current) {
      confirmed.current = false;
      return;
    }
    event.preventDefault();
    setOpen(true);
  }

  function handleConfirm() {
    confirmed.current = true;
    setOpen(false);
    formRef.current?.requestSubmit();
  }

  return (
    <form ref={formRef} action={action} onSubmit={handleSubmit} className="flex flex-col gap-1">
      {children(pending)}
      <FormStatus state={state} />
      <SuperadminConfirm
        subject={subject}
        open={open}
        setOpen={setOpen}
        onConfirm={handleConfirm}
      />
    </form>
  );
}

function FormStatus({ state }: { state: RoleFormState }) {
  if (state.status === "error") {
    return (
      <p role="alert" className="font-mono text-xs text-destructive">
        {state.message}
      </p>
    );
  }
  if (state.status === "saved" && state.message) {
    return (
      <p role="status" className="font-mono text-xs text-muted-foreground">
        {state.message}
      </p>
    );
  }
  return null;
}

type SuperadminConfirmProps = {
  subject: string;
  open: boolean;
  setOpen: (open: boolean) => void;
  onConfirm: () => void;
};

function SuperadminConfirm({ subject, open, setOpen, onConfirm }: SuperadminConfirmProps) {
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="uppercase">Make {subject} a superadmin?</DialogTitle>
          <DialogDescription className="font-mono">
            Superadmins are the CxC VPs. They can add and remove organizers and other
            superadmins.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button onClick={onConfirm}>Make superadmin</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
