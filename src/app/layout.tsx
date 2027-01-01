import type { Metadata } from "next";
import { Golos_Text, Russo_One } from "next/font/google";
import "./globals.css";
import "../lib/fontawesome";
import { BASE_URL } from "@/lib/seo";
import AnalyticsScripts from "@/components/analytics/AnalyticsScripts";
import OutboundLinkTracker from "@/components/analytics/OutboundLinkTracker";

// latin-ext has the Hungarian letters ő and ű
const golos = Golos_Text({
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-golos",
});

const russo = Russo_One({
  subsets: ["latin", "latin-ext"],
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
