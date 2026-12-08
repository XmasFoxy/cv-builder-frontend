"use client";

import { Fragment, useLayoutEffect, useState, type ReactNode } from "react";

export function ResetOnHide({ children }: { children: ReactNode }) {
  const [visit, setVisit] = useState(0);

  // Next.js keeps visited routes mounted inside Activity boundaries.
  useLayoutEffect(() => () => setVisit((current) => current + 1), []);

  return <Fragment key={visit}>{children}</Fragment>;
}
