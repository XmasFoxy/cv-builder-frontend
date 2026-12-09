"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";

import { useTranslation } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { employeesHref, readEmployeesPage, type EmployeesQuery } from "./employees-url";

export function EmployeesPageJump({ query, totalPages }: { query: EmployeesQuery; totalPages: number }) {
  const router = useRouter();
  const t = useTranslation();
  const id = useId();
  const [invalid, setInvalid] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get("page") ?? "").trim();
    const page = readEmployeesPage(value);
    if (String(page) !== value || page > totalPages) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    if (page !== query.page) router.push(employeesHref({ ...query, page }));
  }

  return (
    <form action="/employees" onSubmit={submit} noValidate className="flex flex-col gap-1">
      {query.search && <input type="hidden" name="search" value={query.search} />}
      {query.sort && (
        <>
          <input type="hidden" name="sort_by" value={query.sort.sort_by} />
          <input type="hidden" name="sort_order" value={query.sort.sort_order} />
        </>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={id} className="sr-only">{t("Page number")}</label>
        <Input id={id} name="page" type="text" inputMode="numeric" defaultValue={query.page} required
          onFocus={(event) => event.currentTarget.select()} onChange={() => setInvalid(false)}
          aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined}
          className="w-16 border-(--dashboard-divider) text-center tabular-nums" />
        <Button type="submit" variant="outline" className="border-(--dashboard-divider) bg-transparent text-(--dashboard-text)">
          {t("Go to page")}
        </Button>
      </div>
      {invalid && <p id={`${id}-error`} role="alert" className="text-xs text-(--dashboard-accent)">{t("Enter a page from 1 to {total}.", { total: totalPages })}</p>}
    </form>
  );
}
