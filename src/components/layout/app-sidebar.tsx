
"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Settings, UserRound } from "lucide-react";
import { EmployeeAvatar } from "@/app/(dashboard)/employees/employee-avatar";

import { signOut } from "@/app/login/logout";
import { useTranslation } from "@/components/providers/language-provider";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { settingsPath } from "@/lib/sign-in-destination";

const navigation = [
  {
    label: "Employees",
    href: "/employees",
    icon: "/icons/employees.svg",
  },
  {
    label: "Skills",
    href: "/skills",
    icon: "/icons/skills.svg",
  },
  {
    label: "Languages",
    href: "/languages",
    icon: "/icons/languages.svg",
  },
  {
    label: "CVs",
    href: "/cvs",
    icon: "/icons/cvs.svg",
  },
];

export function AppSidebar({ name, avatar = null }: { name?: string; avatar?: string | null } = {}) {
  const t = useTranslation();
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const profileLabel = name || t("My Profile");
  const menuLabel = name ? t("Open profile menu for {name}", { name }) : t("My profile");
  const qualificationPage = pathname === "/skills" || pathname === "/languages";

  return (
    <aside
      className={`relative flex shrink-0 flex-col transition-[width] duration-200 ${
        collapsed ? "w-[80px]" : "w-[240px]"
      } ${qualificationPage ? "[font-family:var(--font-geist-sans),sans-serif]" : ""}`}
    >
      <div className="flex h-[72px] items-center gap-3 px-5">
        <Image
          src="/icons/logo.svg"
          alt={t("CV Builder logo")}
          width={24}
          height={24}
          className="shrink-0"
        />

        {!collapsed && (
          <span className="truncate text-base font-semibold">
            CV Builder
          </span>
        )}
      </div>

      <button
        type="button"
        aria-label={
          t(collapsed ? "Expand sidebar" : "Collapse sidebar")
        }
        onClick={() => setCollapsed((value) => !value)}
        className="absolute right-2 top-[77px] flex h-7 w-7 items-center justify-center rounded-md text-xl text-(--dashboard-muted) hover:bg-(--dashboard-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--dashboard-muted)"
      >
        {collapsed ? "›" : "‹"}
      </button>

      <nav
        aria-label={t("Main navigation")}
        className="mt-10 flex flex-col gap-2 pr-3"
      >
        {navigation.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? t(item.label) : undefined}
              aria-current={pathname === item.href ? "page" : active ? "location" : undefined}
              className={`flex h-12 items-center gap-4 rounded-r-full px-5 text-base transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--dashboard-muted) ${
                active
                  ? "bg-(--dashboard-active) font-medium"
                  : "text-(--dashboard-muted) hover:bg-(--dashboard-hover)"
              }`}
            >
              <Image
                src={item.icon}
                alt=""
                width={24}
                height={24}
                className="shrink-0 dark:brightness-0 dark:invert dark:opacity-80"
              />

              {!collapsed && (
                <span className="truncate">{t(item.label)}</span>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto shrink-0 px-4 pb-7">
        <DropdownMenu>
          <DropdownMenuTrigger type="button" aria-label={menuLabel} title={collapsed ? profileLabel : undefined}
            className="flex w-full cursor-pointer items-center gap-3 rounded-md text-left hover:bg-(--dashboard-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--dashboard-muted)">
            <EmployeeAvatar src={avatar} initials={name ? Array.from(name)[0].toUpperCase() : <UserRound className="size-5" />}
              className="shrink-0 bg-[#cf3033] font-medium" />
            {!collapsed && <span className="truncate text-base text-(--dashboard-profile)">{profileLabel}</span>}
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-48 [font-family:var(--font-geist-sans),sans-serif]">
            <DropdownMenuItem nativeButton={false} render={<Link href="/profile" prefetch={false} />}
              className="min-h-10 gap-3 px-3 text-base">
              <UserRound aria-hidden="true" className="size-4" /> {t("Profile")}
            </DropdownMenuItem>
            <DropdownMenuItem nativeButton={false}
              render={<Link href={settingsPath} prefetch={false} aria-current={pathname === settingsPath ? "page" : undefined} />}
              className="min-h-10 gap-3 px-3 text-base">
              <Settings aria-hidden="true" className="size-4" /> {t("Settings")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<button type="submit" form="sidebar-logout" />} nativeButton
              className="min-h-10 w-full gap-3 px-3 text-base">
              <LogOut aria-hidden="true" className="size-4" /> {t("Logout")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <form id="sidebar-logout" action={signOut} />
      </div>
    </aside>
  );
}
