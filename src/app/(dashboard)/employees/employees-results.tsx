import { LocalizedText } from "@/components/providers/language-provider";
import { redirect } from "next/navigation";
import { cache, Suspense } from "react";

import { Pagination, PaginationContent, PaginationItem, PaginationLink } from "@/components/ui/pagination";

import { getEmployees } from "./employees-data";
import { EmployeesPageJump } from "./employees-page-jump";
import { EmployeesRows, EmployeesTable } from "./employees-table";
import { employeesHref, type EmployeesQuery } from "./employees-url";

const pageLinkClassName =
  "h-auto rounded px-2 py-1 text-sm font-normal hover:bg-(--dashboard-active) focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--dashboard-muted)";

const readResults = cache(async (query: EmployeesQuery) => {
  const result = await getEmployees(query);
  const lastPage = Math.max(1, result.total_pages);
  if (result.page > lastPage) redirect(employeesHref({ ...query, page: lastPage }));
  return result;
});

export function EmployeesResults({ query }: { query: EmployeesQuery }) {
  const href = employeesHref(query);

  return (
    <>
      <EmployeesTable search={query.search} sort={query.sort}>
        <Suspense key={href} fallback={<EmployeesRows />}>
          <EmployeesResultRows query={query} />
        </Suspense>
      </EmployeesTable>
      <Suspense key={href} fallback={null}>
        <EmployeesPagination query={query} />
      </Suspense>
    </>
  );
}

async function EmployeesResultRows({ query }: { query: EmployeesQuery }) {
  const { items } = await readResults(query);
  return <EmployeesRows items={items} query={query} />;
}

async function EmployeesPagination({ query }: { query: EmployeesQuery }) {
  const { items, page: currentPage, limit, total, total_pages: totalPages } = await readResults(query);
  if (totalPages <= 1) return null;

  const offset = (currentPage - 1) * limit;

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-(--dashboard-muted)">
      <p><LocalizedText message="Showing {from}–{to} of {total} employees" values={{ from: offset + 1, to: offset + items.length, total }} /></p>
      <Pagination aria-label="Employees pagination" className="mx-0 w-auto flex-wrap justify-start gap-x-4 gap-y-2">
        <PaginationContent className="flex-wrap gap-2">
          <PaginationItem>
            {currentPage > 1 ? (
              <PaginationLink className={pageLinkClassName} href={employeesHref({ ...query, page: currentPage - 1 })} prefetch={false}>
                <LocalizedText message="Previous" />
              </PaginationLink>
            ) : (
              <span className="px-2 py-1 opacity-60"><LocalizedText message="Previous" /></span>
            )}
          </PaginationItem>
          <PaginationItem>
            <span aria-current="page" className="rounded bg-(--dashboard-active) px-2 py-1 font-semibold text-(--dashboard-text)">
              <LocalizedText message="Page {page} of {total}" values={{ page: currentPage, total: totalPages }} />
            </span>
          </PaginationItem>
          <PaginationItem>
            {currentPage < totalPages ? (
              <PaginationLink className={pageLinkClassName} href={employeesHref({ ...query, page: currentPage + 1 })} prefetch={false}>
                <LocalizedText message="Next" />
              </PaginationLink>
            ) : (
              <span className="px-2 py-1 opacity-60"><LocalizedText message="Next" /></span>
            )}
          </PaginationItem>
        </PaginationContent>
        <EmployeesPageJump query={query} totalPages={totalPages} />
      </Pagination>
    </div>
  );
}
