
import type { Metadata } from "next";

import { MyQualificationsPage } from "../employees/[employeeId]/my-qualifications-page";

export const metadata: Metadata = { title: "Languages | CV Builder" };

export default function LanguagesPage() {
  return <MyQualificationsPage tab="languages" />;
}
