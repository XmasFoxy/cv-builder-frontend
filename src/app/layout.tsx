
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import { ConnectionStatus } from "@/components/errors/connection-status";
import { UnsupportedDeviceScreen } from "@/components/errors/unsupported-device-screen";
import { AppApolloProvider } from "@/components/providers/apollo-provider";
import { LanguageProvider } from "@/components/providers/language-provider";
import { getRequestLocale } from "@/lib/i18n/request-locale";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CV Builder",
  description: "Create and manage your professional CVs",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
      <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Suspense fallback={null}>
          <LocalizedApplication>{children}</LocalizedApplication>
        </Suspense>
      </body>
    </html>
  );
}

async function LocalizedApplication({ children }: { children: ReactNode }) {
  const locale = await getRequestLocale();
  return (
    <LanguageProvider locale={locale}>
      <div className="min-[768px]:hidden">
        <UnsupportedDeviceScreen />
      </div>
      <div className="hidden min-[768px]:contents">
        <ConnectionStatus>
          <AppApolloProvider>{children}</AppApolloProvider>
        </ConnectionStatus>
      </div>
    </LanguageProvider>
  );
}
