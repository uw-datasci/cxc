/** A hairline rule with a mono label in the middle ("or"), between two ways to sign in. */
export function AuthDivider({ label }: Readonly<{ label: string }>) {
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden className="h-px flex-1 bg-border" />
      <span className="font-mono text-xs tracking-widest text-muted-foreground uppercase">
        {label}
      </span>
      <span aria-hidden className="h-px flex-1 bg-border" />
    </div>
  );
}
