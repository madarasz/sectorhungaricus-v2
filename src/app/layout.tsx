import type { Metadata } from "next";
import "./globals.css";
import "../lib/fontawesome";
import { BASE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: "Sector Hungaricus - Kill Team & Skirmish Gaming in Hungary",
  description: "Kill Team and skirmish wargaming community in Hungary and Budapest - tournaments, beginner-friendly events, and hobby resources.",
  icons: {
    icon: '/favicon.ico',
  },
};

// <html> needs the language of the page, so src/app/[locale]/layout.tsx, src/app/admin/layout.tsx
// and src/app/not-found.tsx render it (see HtmlDocument)
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
