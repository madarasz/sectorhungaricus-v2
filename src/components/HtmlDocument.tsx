import localFont from "next/font/local";
import { Locale } from "@/lib/locale-utils";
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

interface HtmlDocumentProps {
  lang: Locale;
  children: React.ReactNode;
}

// <html> and <body> of all pages. The root layout does not know the locale, so the layouts below it render them
export default function HtmlDocument({ lang, children }: HtmlDocumentProps) {
  return (
    <html lang={lang} suppressHydrationWarning={true}>
      <body className={`${golos.variable} ${russo.variable} font-sans antialiased`}>
        {children}
        <OutboundLinkTracker />
        <AnalyticsScripts />
      </body>
    </html>
  );
}
