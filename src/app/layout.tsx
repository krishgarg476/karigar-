import "@fontsource-variable/manrope";
import "@fontsource-variable/noto-sans-devanagari";
import "@fontsource-variable/noto-serif-devanagari";
import "@fontsource/instrument-serif/latin-400.css";
import "leaflet/dist/leaflet.css";
import "./globals.css";
import "./discovery.css";
import "./creative.css";
import "./commerce.css";
import "./commission.css";
import "./workspace.css";
import "./messaging.css";

import type { Metadata } from "next";
import type { ReactNode } from "react";
import { copy } from "@/lib/i18n";
import { getLocale } from "@/server/i18n/preference";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();

  return {
    title: { default: "KARIGAR", template: "%s | KARIGAR" },
    description: copy[locale].siteDescription,
    robots: { index: false, follow: false },
  };
}

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const locale = await getLocale();

  return (
    <html lang={locale}>
      <body>{children}</body>
    </html>
  );
}
