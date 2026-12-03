import { Suspense } from "react";

import { RetryButton } from "@/components/layout/retry-button";
import { LocalizedText } from "@/components/providers/language-provider";

import { EmployeeDetailsLoading } from "./employee-details-loading";
import { getMyLanguages, getMySkills } from "./employee-profile-data";
import { EmployeeLanguages, EmployeeSkills } from "./employee-qualifications";

type Tab = "skills" | "languages";

export function MyQualificationsPage({ tab }: { tab: Tab }) {
  return (
    <section className="@container font-[family-name:var(--font-geist-sans)]">
      <h1 className="text-base font-normal text-(--dashboard-muted)"><LocalizedText message={tab === "skills" ? "Skills" : "Languages"} /></h1>
      <Suspense fallback={<EmployeeDetailsLoading tab={tab} />}>
        <MyQualifications tab={tab} />
      </Suspense>
    </section>
  );
}

async function MyQualifications({ tab }: { tab: Tab }) {
  if (tab === "skills") {
    const data = await getMySkills();
    if (data) {
      return <EmployeeSkills userId={data.me.id} skills={data.me.skills} categories={data.skillCategories} catalog={data.catalog} />;
    }
  } else {
    const data = await getMyLanguages();
    if (data) {
      return <EmployeeLanguages userId={data.me.id} languages={data.me.languages} catalog={data.catalog} />;
    }
  }

  return (
    <div className="mx-auto max-w-[852px] pt-8">
      {tab === "languages" && <h2 className="mb-4"><LocalizedText message="Current Languages" /></h2>}
      <p role="alert"><LocalizedText message={`Failed to load ${tab}`} /></p>
      <RetryButton />
    </div>
  );
}
