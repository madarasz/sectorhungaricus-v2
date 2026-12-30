import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import PageBlocks from '@/components/PageBlocks'
import { Locale } from '@/lib/locale-utils'
import { getMarkdownContent } from '@/lib/markdown'
import { buildPageMetadata, composeTitle } from '@/lib/seo'
import { PageContent } from '@/types/content'

interface HomePageProps {
  params: Promise<{
    locale: string
  }>
}

async function getPage(locale: string): Promise<PageContent | null> {
  return (await getMarkdownContent('pages', 'welcome-to-sector-hungaricus', locale)) as unknown as PageContent | null
}

export async function generateStaticParams() {
  return [{ locale: 'hu' }, { locale: 'en' }]
}

export async function generateMetadata({ params }: HomePageProps): Promise<Metadata> {
  const { locale } = await params
  const home = await getPage(locale)

  return buildPageMetadata({
    locale: locale as Locale,
    path: '/',
    title: composeTitle(home?.data.metaTitle, home?.data.title),
    description: home?.data.metaDescription,
  })
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params
  const home = await getPage(locale)
  if (!home) notFound()

  return (
    // Only this page has the jagged sticker edges (see globals.css)
    <div className="sticker-style">
      <PageBlocks blocks={home.data.content_blocks} locale={locale} />
    </div>
  )
}
