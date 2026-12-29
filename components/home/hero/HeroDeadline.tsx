import { DeadlineText } from "@/components/shared/DeadlineText";
import { RefreshAt } from "@/components/shared/RefreshAt";
import type { DeadlineNotice } from "@/types/application";

/** The application deadline beside the hero's "Apply now" button. */
export function HeroDeadline({ notice }: Readonly<{ notice: DeadlineNotice }>) {
  return (
    <>
      <DeadlineText notice={notice} className="border-l border-foreground pl-3" />
      {notice.refreshAt && <RefreshAt at={notice.refreshAt} />}
    </>
  );
}
