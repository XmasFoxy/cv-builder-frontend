"use client";

import type { ComponentProps, ReactNode } from "react";
import Link from "next/link";

import { useTranslation } from "@/components/providers/language-provider";

const authLinks = [
  { href: "/login", label: "SIGN IN" },
  { href: "/signup", label: "SIGN UP" },
] as const;

type AuthLayoutProps = {
  currentPage?: (typeof authLinks)[number]["href"];
  title: string;
  description: string;
  className?: string;
  onSubmit?: ComponentProps<"form">["onSubmit"];
  children: ReactNode;
};

export function AuthLayout({
  currentPage,
  title,
  description,
  className = "",
  onSubmit,
  children,
}: AuthLayoutProps) {
  const t = useTranslation();
  return (
    <main className={`min-h-screen bg-[#f5f5f7] text-[#333333] dark:bg-background dark:text-foreground ${currentPage
      ? ""
      : "grid place-items-center py-10"} ${className}`}
    >
      {currentPage && <nav
        aria-label={t("Authentication navigation")}
        className="flex flex-wrap justify-center gap-x-1 gap-y-3 px-4 pt-6 text-sm font-medium"
      >
        {authLinks.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            aria-current={href === currentPage ? "page" : undefined}
            className="inline-flex min-w-32 max-w-full cursor-pointer items-end justify-center border-b-2 border-transparent px-3 pb-4 text-center wrap-anywhere transition-colors hover:text-[#cf3033] focus-visible:outline-2 focus-visible:outline-offset-2 aria-[current=page]:border-[#cf3033] aria-[current=page]:text-[#cf3033] dark:hover:text-destructive dark:aria-[current=page]:border-destructive dark:aria-[current=page]:text-destructive"
          >
            {t(label)}
          </Link>
        ))}
      </nav>}

      <section className={currentPage
        ? "mx-auto mt-24 w-full max-w-[420px] px-6 pb-8 sm:mt-32"
        : "mx-auto w-full max-w-[520px] px-6"}
      >
        <h1 className="text-center text-3xl font-normal">{t(title)}</h1>
        <p className="mt-4 text-center text-sm text-[#666666] dark:text-muted-foreground">{t(description)}</p>

        {onSubmit ? (
          <form onSubmit={onSubmit} noValidate className="mt-10 flex flex-col gap-6">
            {children}
          </form>
        ) : children}
      </section>
    </main>
  );
}

type AuthActionsProps = {
  disabled: boolean;
  submitLabel: string;
  linkHref: string;
  linkLabel: string;
};

export function AuthActions({
  disabled,
  submitLabel,
  linkHref,
  linkLabel,
}: AuthActionsProps) {
  const t = useTranslation();
  return (
    <div className="mt-4 flex flex-col items-center gap-5">
      <button
        type="submit"
        disabled={disabled}
        className="h-11 min-w-[140px] cursor-pointer rounded-full bg-[#cf3033] px-8 text-sm font-medium text-white transition-colors hover:bg-[#b9292c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#cf3033] disabled:cursor-not-allowed disabled:opacity-60 dark:focus-visible:outline-destructive"
      >
        {t(submitLabel)}
      </button>

      <Link
        href={linkHref}
        className="cursor-pointer text-sm transition-colors hover:text-[#cf3033] dark:hover:text-destructive"
      >
        {t(linkLabel)}
      </Link>
    </div>
  );
}
