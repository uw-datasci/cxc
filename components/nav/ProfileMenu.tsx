"use client";

import { UserIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { canApply } from "@/lib/auth/roles";
import { signInHref } from "@/lib/auth/routes";
import { APPLICATION_ROUTES } from "@/lib/constants/application-form";
import { useAuth } from "@/lib/hooks/useAuth";
import { useRole } from "@/lib/hooks/useRole";
import { staffHomeFor } from "@/lib/staff/nav";
import { cn } from "@/lib/utils";

type TileUser = { name?: string | null; email: string; image?: string | null };

/** Grace period for the pointer to cross the gap between the tile and the menu. */
const HOVER_CLOSE_DELAY_MS = 150;

const ITEM_CLASS =
  "cursor-pointer px-2 py-2 font-mono text-sm tracking-widest uppercase focus:text-primary";

/**
 * The navbar's profile tab: a square avatar tile that opens an account menu. Shown in every
 * session state — a guest gets Sign in / Apply, a signed-in user gets their application and
 * Sign out. The session read is for display only; the pages it links to do the real checks.
 *
 * With a mouse the menu also opens on hover and closes shortly after the pointer leaves both
 * the tile and the menu; clicking the tile does nothing. Touch taps and Enter / Space toggle it.
 */
export function ProfileMenu() {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isPending, signOut } = useAuth();
  const role = useRole(user?.id);
  const staffHome = role ? staffHomeFor(role) : null;
  const [open, setOpen] = useState(false);
  const openedByHover = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(closeTimer.current), []);

  if (isPending) {
    return <span aria-hidden className="block size-9 bg-muted lg:size-10" />;
  }

  function handleOpenChange(next: boolean) {
    clearTimeout(closeTimer.current);
    openedByHover.current = false;
    setOpen(next);
  }

  function handlePointerEnter(event: React.PointerEvent) {
    if (event.pointerType !== "mouse") return;
    clearTimeout(closeTimer.current);
    if (open) return;
    openedByHover.current = true;
    setOpen(true);
  }

  function handlePointerLeave(event: React.PointerEvent) {
    if (event.pointerType !== "mouse" || !openedByHover.current) return;
    clearTimeout(closeTimer.current);
    // openedByHover stays set until the next open so the close-focus guard below still sees it.
    closeTimer.current = setTimeout(() => setOpen(false), HOVER_CLOSE_DELAY_MS);
  }

  // A mouse click on the tile does nothing: hover owns the mouse. Preventing the default
  // makes Radix skip its pointerdown toggle. Touch taps and Enter / Space still toggle.
  function handleTriggerPointerDown(event: React.PointerEvent) {
    if (event.pointerType === "mouse") event.preventDefault();
  }

  // A hover-opened menu should not push focus onto the tile when it closes.
  function skipHoverCloseFocus(event: Event) {
    if (openedByHover.current) event.preventDefault();
  }

  async function handleSignOut() {
    await signOut();
    router.refresh();
  }

  const label = user ? `Account menu for ${user.name?.trim() || user.email}` : "Account menu";

  return (
    // Non-modal: a modal menu disables pointer events outside it, which breaks hover tracking.
    <DropdownMenu open={open} onOpenChange={handleOpenChange} modal={false}>
      <DropdownMenuTrigger
        aria-label={label}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handleTriggerPointerDown}
        className="group/profile relative block cursor-pointer outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <ProfileTile user={user} />
        <ReticleTicks />
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-auto max-w-72 min-w-60 p-0"
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onCloseAutoFocus={skipHoverCloseFocus}
      >
        <div className="flex items-center gap-3 p-3">
          <ProfileTile user={user} large />
          <div className="flex min-w-0 flex-col">
            {user ? (
              <>
                <span className="truncate font-bold">{user.name?.trim() || user.email}</span>
                {user.name?.trim() ? (
                  <span className="truncate font-mono text-xs text-muted-foreground">
                    {user.email}
                  </span>
                ) : null}
              </>
            ) : (
              <>
                <span className="font-bold uppercase">Guest</span>
                <span className="font-mono text-xs text-muted-foreground">Not signed in</span>
              </>
            )}
          </div>
        </div>

        <DropdownMenuSeparator className="mx-0 my-0" />

        <div className="p-1">
          {user ? (
            <>
              {staffHome ? (
                <DropdownMenuItem asChild className={ITEM_CLASS}>
                  <Link href={staffHome}>[Staff portal]</Link>
                </DropdownMenuItem>
              ) : null}
              {role === null || canApply(role) ? (
                <DropdownMenuItem asChild className={ITEM_CLASS}>
                  <Link href={APPLICATION_ROUTES.continue}>[My application]</Link>
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuSeparator />
              <DropdownMenuItem className={ITEM_CLASS} onSelect={handleSignOut}>
                [Sign out]
              </DropdownMenuItem>
            </>
          ) : (
            <>
              <DropdownMenuItem asChild className={ITEM_CLASS}>
                <Link href={signInHref(pathname)}>[Sign in]</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className={ITEM_CLASS}>
                <Link href={APPLICATION_ROUTES.welcome}>[Apply]</Link>
              </DropdownMenuItem>
            </>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Square avatar with the session marker on its bottom-right corner: hollow for a guest,
 * solid BLUE when signed in (the 8px marker squares of the hero reticle).
 */
function ProfileTile({ user, large = false }: { user: TileUser | null; large?: boolean }) {
  return (
    <span className="relative block">
      <Avatar
        className={cn(
          "border border-border transition-colors after:hidden motion-reduce:transition-none",
          "group-hover/profile:border-primary group-focus-visible/profile:border-primary group-data-[state=open]/profile:border-primary",
          large ? "size-12" : "size-9 lg:size-10"
        )}
      >
        {user?.image ? (
          <AvatarImage src={user.image} alt="" referrerPolicy="no-referrer" />
        ) : null}
        {user ? (
          <AvatarFallback className="bg-primary font-mono text-sm font-bold tracking-widest text-primary-foreground">
            {initials(user)}
          </AvatarFallback>
        ) : (
          <AvatarFallback className="bg-card text-muted-foreground">
            <UserIcon aria-hidden className={large ? "size-6" : "size-5"} />
          </AvatarFallback>
        )}
      </Avatar>
      <span
        aria-hidden
        className={cn(
          "absolute -right-1 -bottom-1 size-2 ring-2",
          large ? "ring-popover" : "ring-background",
          user ? "bg-primary" : "border-2 border-primary bg-background"
        )}
      />
    </span>
  );
}

/**
 * BLUE corner brackets that "lock on" around the tile while it is hovered, focused, or open.
 * Three corners only: the session marker is the fourth.
 */
function ReticleTicks() {
  const tick = "absolute size-1.5 border-primary";
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute -inset-1.5 opacity-0 transition-opacity group-hover/profile:opacity-100 group-focus-visible/profile:opacity-100 group-data-[state=open]/profile:opacity-100 motion-reduce:transition-none"
    >
      <span className={cn(tick, "top-0 left-0 border-t-2 border-l-2")} />
      <span className={cn(tick, "top-0 right-0 border-t-2 border-r-2")} />
      <span className={cn(tick, "bottom-0 left-0 border-b-2 border-l-2")} />
    </span>
  );
}

/** Up to two initials from the name, else the first character of the email. */
function initials({ name, email }: TileUser): string {
  const words = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (words.length > 0) {
    return words
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase();
  }
  return email.charAt(0).toUpperCase();
}
