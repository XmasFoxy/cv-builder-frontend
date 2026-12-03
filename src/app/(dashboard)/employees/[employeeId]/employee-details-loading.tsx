import { LocalizedText } from "@/components/providers/language-provider";
import type { EmployeeProfileTab } from "../employees-url";

export function EmployeeDetailsLoading({ tab }: { tab: EmployeeProfileTab }) {
  if (tab === "profile") {
    return (
      <div role="status" className="mx-auto flex max-w-[852px] flex-col items-center gap-4 pt-5 text-(--dashboard-muted)">
        <span aria-hidden="true" className="size-[120px] rounded-full bg-(--dashboard-active) motion-safe:animate-pulse" />
        <LocalizedText message="Loading profile…" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[852px] pt-8">
      {tab === "languages" && <h2><LocalizedText message="Current Languages" /></h2>}
      <div role="status" className="mt-5 text-(--dashboard-muted)">
        <LocalizedText message={`Loading ${tab}…`} />
        <div aria-hidden="true" className="mt-4 h-4 w-48 max-w-full rounded bg-(--dashboard-active) motion-safe:animate-pulse" />
      </div>
    </div>
  );
}
