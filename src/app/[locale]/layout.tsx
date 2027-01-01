import { LocaleProvider } from "@/contexts/LocaleContext";
import { Locale } from "@/lib/locale-utils";
import Navigation from "@/components/Navigation";
import { getMarkdownContent, getNavigationTopics, getSiteSettings } from "@/lib/markdown";
import { BASE_URL, SITE_NAME, DISCORD_INVITE_URL } from "@/lib/seo";
import { NavigationTopic } from "@/types/content";
import JsonLd from "@/components/JsonLd";
import Footer from "@/components/Footer";
import HtmlDocument from "@/components/HtmlDocument";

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

  const [topics, sitemapTopics, settings] = await Promise.all([
    getNavigationTopics(validLocale),
    getNavigationTopics(validLocale, { includeHidden: true }),
    getSiteSettings(validLocale),
  ])

  // The menu and the footer do not show a topic without links
  const withItems = (list: NavigationTopic[]) => list.filter(({ items }) => items.length > 0)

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
    <HtmlDocument lang={validLocale}>
      <LocaleProvider initialLocale={validLocale}>
        <JsonLd data={[organizationLd, websiteLd]} />
        <Navigation
          calendarTitle={calendarTitle}
          aboutTitle={aboutTitle}
          supportTitle={supportTitle}
          menuLabel={settings.menu_label}
          topics={withItems(topics)}
        />
        <main className="min-h-screen">
          {children}
        </main>
        <Footer
          locale={validLocale}
          calendarTitle={calendarTitle}
          aboutTitle={aboutTitle}
          supportTitle={supportTitle}
          note={settings.footer_note}
          topics={withItems(sitemapTopics)}
        />
      </LocaleProvider>
    </HtmlDocument>
  );
}
