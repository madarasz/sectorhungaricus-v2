import { getMarkdownContent } from '@/lib/markdown'
import { ContentBlock, PageContent } from '@/types/content'
import { loadCalendar } from './loadCalendar'
import NextEvents from './NextEvents'

interface NextEventsBlockProps {
  block: ContentBlock & { type: 'next_events' }
  locale: string
}

// The event types, the venues and the calendar come from the block on the Calendar page
export default async function NextEventsBlock({ block, locale }: NextEventsBlockProps) {
  const { title, link_label, count } = block
  if (!title || !link_label || !count) throw new Error('A next_events block must have title, link_label and count')

  const page = (await getMarkdownContent('pages', 'calendar', locale)) as unknown as PageContent | null
  const calendar = page?.data.content_blocks?.find(({ type }) => type === 'event_calendar')
  if (!calendar) throw new Error('A next_events block needs an event_calendar block on the calendar page')

  const { data } = await loadCalendar(calendar)
  return <NextEvents data={data} title={title} linkLabel={link_label} count={count} locale={locale} />
}
