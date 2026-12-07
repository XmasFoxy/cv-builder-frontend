"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { RetryScreen } from "@/components/errors/retry-screen";

export function CvsConnectionError() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <RetryScreen embedded retrying={pending} onRetry={() => startTransition(() => router.refresh())} />
  );
}
