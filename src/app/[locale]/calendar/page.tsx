import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import ContentBlockRenderer from '@/components/content-blocks/ContentBlockRenderer'
import { Locale } from '@/lib/locale-utils'
import { getMarkdownContent } from '@/lib/markdown'
import { buildPageMetadata, composeTitle } from '@/lib/seo'
import { PageContent } from '@/types/content'

interface CalendarPageProps {
  params: Promise<{
    locale: string
  }>
}

async function getPage(locale: string): Promise<PageContent | null> {
  return (await getMarkdownContent('pages', 'calendar', locale)) as unknown as PageContent | null
}

export async function generateStaticParams() {
  return [{ locale: 'hu' }, { locale: 'en' }]
}

export async function generateMetadata({ params }: CalendarPageProps): Promise<Metadata> {
  const { locale } = await params
  const calendar = await getPage(locale)

  return buildPageMetadata({
    locale: locale as Locale,
    path: '/calendar/',
    title: composeTitle(calendar?.data.metaTitle, calendar?.data.title),
    description: calendar?.data.metaDescription,
  })
}

export default async function CalendarPage({ params }: CalendarPageProps) {
  const { locale } = await params
  const calendar = await getPage(locale)
  if (!calendar) notFound()

  return (
    <div className="pb-14 lg:pb-20">
      {calendar.data.content_blocks?.map((block, index) => (
        // The calendar uses the full width of the screen
        <div key={index} className={block.type === 'event_calendar' ? '' : 'page-width pt-12 lg:pt-16'}>
          <ContentBlockRenderer block={block} locale={locale} />
        </div>
      ))}
    </div>
  )
}
