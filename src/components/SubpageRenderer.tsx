import { SubpageContent } from '@/types/content'
import ContentBlockRenderer from './content-blocks/ContentBlockRenderer'

interface SubpageRendererProps {
  subpage: SubpageContent
  locale: string
}

export default function SubpageRenderer({ subpage, locale }: SubpageRendererProps) {
  return (
    <div className="min-w-0">
      {!subpage.data['hide-title'] && (
        <h1 className="page-title mb-6">{subpage.data.title}</h1>
      )}

      <div className="space-y-10 lg:space-y-14">
        {subpage.data.content_blocks?.map((block, index) => (
          <ContentBlockRenderer key={index} block={block} locale={locale} />
        ))}
      </div>
    </div>
  )
}