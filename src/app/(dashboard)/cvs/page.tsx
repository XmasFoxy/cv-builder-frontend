import { Suspense } from "react";

import { CvsContent, CvsListLayout } from "./cvs-content";
import { CvsTable } from "./cvs-table";
import { cvsHref, readCvsQuery } from "./cvs-url";

export default async function CVsPage({ searchParams }: PageProps<"/cvs">) {
  const query = readCvsQuery(await searchParams);
  return (
    <Suspense key={cvsHref(query)} fallback={
      <CvsListLayout query={query}><CvsTable query={query} /></CvsListLayout>
    }>
      <CvsContent query={query} />
    </Suspense>
  );
}
