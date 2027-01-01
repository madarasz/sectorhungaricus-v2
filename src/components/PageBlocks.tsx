import { ContentBlock } from '@/types/content'
import ContentBlockRenderer from './content-blocks/ContentBlockRenderer'

interface PageBlocksProps {
  blocks: ContentBlock[] | undefined
  locale: string
}

// These blocks use the full width of the screen
const FULL_WIDTH_BLOCKS: ContentBlock['type'][] = ['banner_block', 'next_events', 'event_calendar']

// Content blocks of a page without a side menu
export default function PageBlocks({ blocks, locale }: PageBlocksProps) {
  return blocks?.map((block, index) => (
    <div key={index} className={FULL_WIDTH_BLOCKS.includes(block.type) ? '' : 'page-width py-12 lg:py-16'}>
      <ContentBlockRenderer block={block} locale={locale} />
    </div>
  ))
}
