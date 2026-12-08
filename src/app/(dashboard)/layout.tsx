
import { cookies } from "next/headers";
import { Suspense, type ReactNode } from "react";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { readViewer } from "@/lib/current-employee";
import { accessCookie } from "@/lib/session-cookies";

export const instant = false;

async function CurrentEmployeeSidebar() {
  const token = (await cookies()).get(accessCookie)?.value;
  const viewer = token ? await readViewer(token).catch(() => null) : null;
  const name = [viewer?.first_name?.trim(), viewer?.last_name?.trim()].filter(Boolean).join(" ");
  return <AppSidebar name={name} avatar={viewer?.avatar} />;
}

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="dashboard flex h-dvh overflow-hidden bg-(--dashboard-background) text-(--dashboard-text)">
      <Suspense fallback={<AppSidebar />}>
        <CurrentEmployeeSidebar />
      </Suspense>

      <main
        tabIndex={0}
        className="relative min-h-0 min-w-0 flex-1 overflow-auto px-8 py-8 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--dashboard-muted)"
      >
        {children}
      </main>
    </div>
  );
}
