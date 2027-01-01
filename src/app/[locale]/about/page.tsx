import { getMarkdownContent } from '@/lib/markdown'
import { PageContent } from '@/types/content'
import { Locale } from '@/lib/locale-utils'
import { buildPageMetadata, composeTitle } from '@/lib/seo'
import { Metadata } from 'next'
import { notFound } from 'next/navigation'

interface AboutPageProps {
  params: Promise<{
    locale: string
  }>
}

export async function generateStaticParams() {
  return [{ locale: 'hu' }, { locale: 'en' }]
}

export async function generateMetadata({ params }: AboutPageProps): Promise<Metadata> {
  const { locale } = await params
  const validLocale = locale as Locale
  const about = await getMarkdownContent('pages', 'about-us', validLocale) as PageContent | null

  return buildPageMetadata({
    locale: validLocale,
    path: '/about/',
    title: composeTitle(about?.data.metaTitle, about?.data.title),
    description: about?.data.metaDescription,
  })
}

export default async function AboutPage({ params }: AboutPageProps) {
  const { locale } = await params
  const validLocale = locale as Locale
  
  const aboutContent = await getMarkdownContent('pages', 'about-us', validLocale) as PageContent | null

  if (!aboutContent) notFound()

  return (
    <div className="page-width pt-6 pb-14 lg:pb-20">
      <h1 className="page-title mb-6">{aboutContent.data.title}</h1>
      <div className="prose" dangerouslySetInnerHTML={{ __html: aboutContent.contentHtml }} />
    </div>
  )
}
