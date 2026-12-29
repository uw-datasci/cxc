import { DeadlineProvider } from "@/components/portal/DeadlineProvider";
import { StaffApplyScreen } from "@/components/portal/StaffApplyScreen";
import { getAuthContext } from "@/lib/auth/guard";
import { canApply } from "@/lib/auth/roles";
import { applicationService } from "@/server/applications/applications.service";

/**
 * Staff (volunteer and up) see a friendly "you can't apply" screen instead of any step. Just
 * the UI: the application service and the `application` RLS policies refuse their writes.
 */
export default async function ApplyLayout({ children }: { children: React.ReactNode }) {
  const auth = await getAuthContext();
  if (auth && !canApply(auth.role)) return <StaffApplyScreen role={auth.role} />;
  return (
    <DeadlineProvider notice={applicationService.getDeadlineNotice()}>
      {children}
    </DeadlineProvider>
  );
}
