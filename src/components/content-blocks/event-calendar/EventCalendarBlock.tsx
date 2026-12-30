import JsonLd from '@/components/JsonLd'
import { CalendarConfig, CalendarSnapshot, dateOf, fetchCalendar } from '@/lib/calendar'
import { getHighlightedEvents } from '@/lib/markdown'
import { BASE_URL, SITE_NAME } from '@/lib/seo'
import { ContentBlock } from '@/types/content'
import EventCalendar from './EventCalendar'

interface EventCalendarBlockProps {
  block: ContentBlock & { type: 'event_calendar' }
  locale: string
}

// Loads the events at build time. The page also loads them in the browser, so a failure here only leaves the
// highlighted events in the static page.
export default async function EventCalendarBlock({ block, locale }: EventCalendarBlockProps) {
  const { calendar_id, title_words, event_types, venues, calendar_labels } = block
  if (!calendar_id || !title_words || !event_types || !venues || !calendar_labels) {
    throw new Error('An event_calendar block must have calendar_id, title_words, event_types, venues and calendar_labels')
  }

  const now = new Date()
  const config: CalendarConfig = { calendarId: calendar_id, titleWords: title_words, eventTypes: event_types, venues }
  const highlights = await getHighlightedEvents(dateOf(now.toISOString()))
  let snapshot: CalendarSnapshot = { google: [], bookings: [] }
  try {
    snapshot = await fetchCalendar(config, now)
  } catch (error) {
    console.warn('Could not load the calendar events:', error)
  }

  const eventsLd = highlights.map(({ title, start, url, city }) => ({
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
      <EventCalendar
        config={config}
        labels={calendar_labels}
        highlights={highlights}
        buildSnapshot={snapshot}
        buildTime={now.toISOString()}
        locale={locale}
      />
    </>
  )
}
