"use client";

import { LocalizedText } from "@/components/providers/language-provider";
import { useRouter } from "next/navigation";
import { ErrorAction } from "./error-screen";

export function GoBackButton() {
  const router = useRouter();

  function goBack() {
    if (window.history.length > 1) {
      router.back();
    } else {
      router.replace("/");
    }
  }

  return <ErrorAction onClick={goBack}><LocalizedText message="GO BACK" /></ErrorAction>;
}
