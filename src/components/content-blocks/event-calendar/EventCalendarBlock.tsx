import JsonLd from '@/components/JsonLd'
import { BASE_URL, SITE_NAME } from '@/lib/seo'
import { ContentBlock } from '@/types/content'
import EventCalendar from './EventCalendar'
import { loadCalendar } from './loadCalendar'

interface EventCalendarBlockProps {
  block: ContentBlock & { type: 'event_calendar' }
  locale: string
}

export default async function EventCalendarBlock({ block, locale }: EventCalendarBlockProps) {
  const { data, labels } = await loadCalendar(block)

  const eventsLd = data.highlights.map(({ title, start, url, city }) => ({
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: title,
    startDate: start,
    url,
    location: { '@type': 'Place', name: city, address: city },
    eventStatus: 'https://schema.org/EventScheduled',
    organizer: { '@type': 'Organization', name: SITE_NAME, url: BASE_URL },
  }))

  return (
    <>
      {eventsLd.length > 0 && <JsonLd data={eventsLd} />}
      <EventCalendar data={data} labels={labels} locale={locale} />
    </>
  )
}
