"use client";

import { ArrowDown, ArrowDownUp, ArrowUp, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { useTranslation } from "@/components/providers/language-provider";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

import { EmployeeAvatar } from "./employee-avatar";
import type { Employee } from "./employees-data";
import { employeeProfileHref, employeesHref, type EmployeesQuery, type EmployeesSort, type EmployeesSortField } from "./employees-url";

const columns: { label: string; sortField?: EmployeesSortField }[] = [
  { label: "Avatar" },
  { label: "First Name", sortField: "first_name" },
  { label: "Last Name", sortField: "last_name" },
  { label: "Email" },
  { label: "Department", sortField: "department" },
  { label: "Position", sortField: "position" },
  { label: "Profile" },
];

export function EmployeesTable({
  search,
  sort,
  children = <EmployeesRows />,
}: {
  search?: string;
  sort?: EmployeesSort;
  children?: ReactNode;
}) {
  const t = useTranslation();
  return (
    <Table
      aria-label={t("Employees")}
      className="min-w-[640px]"
      containerProps={{
        role: "region",
        "aria-label": t("Employees table"),
        tabIndex: 0,
        className: "mt-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--dashboard-muted)",
      }}
    >
      <TableHeader>
        <TableRow className="border-b border-(--dashboard-divider)">
          {columns.map(({ label, sortField }) => {
            const activeOrder = sort && sort.sort_by === sortField ? sort.sort_order : undefined;
            const nextOrder = activeOrder === "ASC" ? "DESC" : "ASC";
            const Icon = activeOrder === "ASC" ? ArrowUp : activeOrder === "DESC" ? ArrowDown : ArrowDownUp;

            return (
              <TableHead
                key={label}
                scope="col"
                aria-sort={activeOrder ? (activeOrder === "ASC" ? "ascending" : "descending") : undefined}
                className="px-4 py-3 font-semibold first:w-20"
              >
                {sortField && search !== undefined ? (
                  <Link
                    aria-label={t(nextOrder === "ASC" ? "{label}, sort ascending" : "{label}, sort descending", { label: t(label) })}
                    className="inline-flex items-center gap-1 rounded hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--dashboard-muted)"
                    href={employeesHref({ search, sort: { sort_by: sortField, sort_order: nextOrder } })}
                    prefetch={false}
                    scroll={false}
                  >
                    {t(label)}
                    <Icon aria-hidden="true" className={activeOrder ? "size-4" : "size-4 text-(--dashboard-muted)"} />
                  </Link>
                ) : (
                  <span className={label === "Avatar" || label === "Profile" ? "sr-only" : undefined}>{t(label)}</span>
                )}
              </TableHead>
            );
          })}
        </TableRow>
      </TableHeader>
      {children}
    </Table>
  );
}

export function EmployeesRows({
  items,
  query = { search: "", page: 1 },
}: {
  items?: Employee[];
  query?: EmployeesQuery;
}) {
  const t = useTranslation();
  return (
    <TableBody>
      {items?.map(({ id, email, profile, department, position }) => {
        const name = [profile.first_name?.trim(), profile.last_name?.trim()].filter(Boolean).join(" ") || email;
        const [initial] = name;

        return (
          <TableRow key={id} className="h-[72px] border-b border-(--dashboard-divider)">
            <TableCell className="px-4 py-3">
              <EmployeeAvatar src={profile.avatar} initials={initial?.toUpperCase() ?? ""} />
            </TableCell>
            <TableCell className="px-4 py-3 whitespace-normal wrap-anywhere">{profile.first_name}</TableCell>
            <TableCell className="px-4 py-3 whitespace-normal wrap-anywhere">{profile.last_name}</TableCell>
            <TableCell className="px-4 py-3 whitespace-normal wrap-anywhere">{email}</TableCell>
            <TableCell className="px-4 py-3 whitespace-normal wrap-anywhere">{department?.name}</TableCell>
            <TableCell className="px-4 py-3 whitespace-normal wrap-anywhere">{position?.name}</TableCell>
            <TableCell className="w-16 px-3 text-center">
              <Link
                aria-label={t("View profile for {name}", { name })}
                href={employeeProfileHref(id, query)}
                prefetch={false}
                className={buttonVariants({
                  variant: "ghost",
                  size: "icon",
                  className: "size-10 rounded-full text-(--dashboard-muted) hover:bg-(--dashboard-active) focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-(--dashboard-muted)",
                })}
              >
                <ChevronRight aria-hidden="true" className="size-5" />
              </Link>
            </TableCell>
          </TableRow>
        );
      })}
      {!items?.length && (
        <TableRow>
          <TableCell colSpan={columns.length} className="px-4 py-6 text-(--dashboard-muted)">
            {items ? (
              t("No users found")
            ) : (
              <p role="status" className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="size-4 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin"
                />
                {t("Loading employees…")}
              </p>
            )}
          </TableCell>
        </TableRow>
      )}
    </TableBody>
  );
}
