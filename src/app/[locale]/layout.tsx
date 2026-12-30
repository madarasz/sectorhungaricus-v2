import { LocaleProvider } from "@/contexts/LocaleContext";
import { Locale, getLocalizedPath } from "@/lib/locale-utils";
import Navigation from "@/components/Navigation";
import { getMarkdownContent, getNavigationTopics, getSiteSettings } from "@/lib/markdown";
import { BASE_URL, SITE_NAME, DISCORD_INVITE_URL } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import Image from "next/image";
import Link from "next/link";
import KofiWidget from "@/components/KofiWidget";

interface LocaleLayoutProps {
  children: React.ReactNode;
  params: Promise<{
    locale: string;
  }>;
}

export async function generateStaticParams() {
  return [{ locale: 'hu' }, { locale: 'en' }] // Generate both Hungarian and English versions
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;
  const validLocale = locale as Locale;

  // Fetch navigation data from CMS based on current locale
  const [calendarData, aboutData, supportData] = await Promise.allSettled([
    getMarkdownContent('pages', 'calendar', validLocale),
    getMarkdownContent('pages', 'about-us', validLocale),
    getMarkdownContent('pages', 'support-us', validLocale)
  ])
  
  const calendarTitle = (
    calendarData.status === 'fulfilled' && calendarData.value?.data?.title as string
  ) || ''
  
  const aboutTitle = (
    aboutData.status === 'fulfilled' && aboutData.value?.data?.title as string
  ) || ''
  
  const supportTitle = (
    supportData.status === 'fulfilled' && supportData.value?.data?.title as string
  ) || ''

  const [topics, settings] = await Promise.all([getNavigationTopics(validLocale), getSiteSettings(validLocale)])

  const organizationLd = {
    '@context': 'https://schema.org',
    '@type': 'SportsOrganization',
    name: SITE_NAME,
    url: `${BASE_URL}/${validLocale}/`,
    logo: `${BASE_URL}/images/logo/app-icon.png`,
    sameAs: [DISCORD_INVITE_URL],
    areaServed: [
      { '@type': 'Country', name: 'Hungary' },
      { '@type': 'City', name: 'Budapest' },
    ],
    knowsAbout: ['Kill Team', 'Warhammer 40,000', 'Tabletop wargaming', 'Spearhead'],
  }

  const websiteLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: BASE_URL,
    inLanguage: validLocale === 'hu' ? 'hu-HU' : 'en-US',
  }

  return (
    <LocaleProvider initialLocale={validLocale}>
      <JsonLd data={[organizationLd, websiteLd]} />
      <Navigation
        calendarTitle={calendarTitle}
        aboutTitle={aboutTitle}
        supportTitle={supportTitle}
        menuLabel={settings.menu_label}
        topics={topics}
      />
      <main className="min-h-screen">
        {children}
      </main>
      <footer className="bg-charcoal text-cream py-11">
        <div className="page-width flex flex-wrap items-center gap-x-12 gap-y-5">
          <Image src="/images/logo/logo-gold.svg" alt="" width={84} height={74} className="w-21 h-auto" unoptimized />
          <div className="flex flex-wrap gap-x-8 font-semibold">
            <Link href={getLocalizedPath("/about", validLocale)} className="footer-link">{aboutTitle}</Link>
            <KofiWidget buttonText={supportTitle} popoverDirection="up" className="footer-link" />
            <a href={DISCORD_INVITE_URL} target="_blank" rel="noopener noreferrer" className="footer-link">Discord</a>
          </div>
          <p className="basis-80 grow text-[0.9375rem] text-cream/80">{settings.footer_note}</p>
        </div>
      </footer>
    </LocaleProvider>
  );
}
