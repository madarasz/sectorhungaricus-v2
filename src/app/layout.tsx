import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import "../lib/fontawesome";
import { BASE_URL } from "@/lib/seo";
import AnalyticsScripts from "@/components/analytics/AnalyticsScripts";
import OutboundLinkTracker from "@/components/analytics/OutboundLinkTracker";

// The font files are in the repository, because a build that downloads them from Google Fonts can fail.
// See "Typography" in branding/README.md
const golos = localFont({
  src: "../fonts/golos-text.woff2",
  weight: "400 600",
  variable: "--font-golos",
});

const russo = localFont({
  src: "../fonts/russo-one.woff2",
  weight: "400",
  variable: "--font-russo",
});

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: "Sector Hungaricus - Kill Team & Skirmish Gaming in Hungary",
  description: "Kill Team and skirmish wargaming community in Hungary and Budapest - tournaments, beginner-friendly events, and hobby resources.",
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {

  return (
    <html lang="hu" suppressHydrationWarning={true}>
      <head>
        <script dangerouslySetInnerHTML={{
          __html: `document.documentElement.setAttribute('lang', window.location.pathname.startsWith('/en') ? 'en' : 'hu');`
        }} />
      </head>
      <body className={`${golos.variable} ${russo.variable} font-sans antialiased`}>
        {children}
        <OutboundLinkTracker />
        <AnalyticsScripts />
      </body>
    </html>
  );
}
