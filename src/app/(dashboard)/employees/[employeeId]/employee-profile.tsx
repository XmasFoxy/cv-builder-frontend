"use client";

import { LocalizedText, useLocale, useTranslation } from "@/components/providers/language-provider";
import { CircleCheck } from "lucide-react";
import { RetryButton } from "@/components/layout/retry-button";
import { EmployeeAvatar } from "../employee-avatar";
import { EmployeeAvatarUpload } from "./employee-avatar-upload";
import type { EmployeeProfile, ProfileOptions } from "./employee-profile-data";
import { EmployeeProfileForm } from "./employee-profile-form";
import { SendVerificationButton } from "./send-verification-button";

export function EmployeeProfileDetails({ employee, name, options, isEmployeeOwner }: {
  employee: EmployeeProfile;
  name: string;
  options?: ProfileOptions | null;
  isEmployeeOwner: boolean;
}) {
  const locale = useLocale();
  const t = useTranslation();
  const { profile, email, department, position, created_at } = employee;
  const canVerifyEmail = isEmployeeOwner && employee.is_verified === false;
  const firstName = profile.first_name?.trim();
  const lastName = profile.last_name?.trim();
  const names = [firstName, lastName].filter((part): part is string => Boolean(part));
  const initials = (names.length ? names : [email])
    .map((part) => Array.from(part)[0])
    .join("")
    .toUpperCase();

  // GraphQL can serialize Date to a string containing the Unix timestamp in milliseconds.
  const memberSince = new Date(/^\d+$/.test(created_at) ? Number(created_at) : created_at);
  const hasMembershipDate = Number.isFinite(memberSince.getTime());
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" });
  const [memberSincePrefix, memberSinceSuffix] = t("A member since {date}").split("{date}");
  const fields = [
    { label: "First Name", value: firstName },
    { label: "Last Name", value: lastName },
    { label: "Department", value: department?.name },
    { label: "Position", value: position?.name },
  ];

  return (
    <div className="mx-auto max-w-[852px] pt-5">
      <div className="flex flex-col items-center text-center">
        {isEmployeeOwner ? (
          <EmployeeAvatarUpload key={employee.id} userId={employee.id} src={profile.avatar} initials={initials} />
        ) : (
          <EmployeeAvatar
            src={profile.avatar}
            initials={initials}
            className="aspect-square size-[120px] h-auto max-w-full text-[40px]"
          />
        )}
        <h1 className="mt-7 text-2xl font-medium wrap-anywhere">{name}</h1>
        <p className="mt-1 text-(--dashboard-muted) wrap-anywhere">{email}</p>
        {isEmployeeOwner && employee.is_verified && (
          <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-green-800 dark:text-green-300">
            <CircleCheck aria-hidden="true" className="size-4" />
            <LocalizedText message="Email verified" />
          </p>
        )}
        <p className="mt-1">
          {hasMembershipDate ? (
            <>{memberSincePrefix}<time dateTime={memberSince.toISOString()}>{dateFormat.format(memberSince)}</time>{memberSinceSuffix}</>
          ) : t("Member since date unavailable")}
        </p>
      </div>
      {options ? <EmployeeProfileForm employee={employee} options={options} canVerifyEmail={canVerifyEmail} /> : (
        <dl className="mt-12 grid gap-x-8 gap-y-5 @md:grid-cols-2">
          {fields.map(({ label, value }) => (
            <div key={label} className="min-w-0">
              <dt className="px-4 text-xs text-(--dashboard-muted)">{t(label)}</dt>
              <dd className="flex min-h-12 items-center border border-(--dashboard-divider) px-3 py-2 wrap-anywhere">
                {value || <span className="text-(--dashboard-muted)">—<span className="sr-only"><LocalizedText message="Not provided" /></span></span>}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {!options && canVerifyEmail && (
        <div className="mt-8 flex justify-end">
          <SendVerificationButton />
        </div>
      )}
      {options === null && (
        <div className="mt-4">
          <p role="alert"><LocalizedText message="Failed to load departments and positions" /></p>
          <RetryButton />
        </div>
      )}
    </div>
  );
}
