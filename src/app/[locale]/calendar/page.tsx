import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import PageBlocks from '@/components/PageBlocks'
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

  return <PageBlocks blocks={calendar.data.content_blocks} locale={locale} />
}
