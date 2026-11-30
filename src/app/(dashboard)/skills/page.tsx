import type { Metadata } from "next";

import { MyQualificationsPage } from "../employees/[employeeId]/my-qualifications-page";

export const metadata: Metadata = { title: "Skills | CV Builder" };

export default function SkillsPage() {
  return <MyQualificationsPage tab="skills" />;
}
