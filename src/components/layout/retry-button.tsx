"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { LocalizedText } from "@/components/providers/language-provider";
import { Button } from "@/components/ui/button";

export function RetryButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      variant="outline"
      className="mt-4 h-10 rounded-full bg-transparent px-6"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
    >
      <LocalizedText message={pending ? "Retrying…" : "Retry"} />
    </Button>
  );
}
