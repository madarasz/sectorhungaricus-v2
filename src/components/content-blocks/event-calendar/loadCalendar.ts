import { CalendarConfig, CalendarSnapshot, HighlightedEvent, dateOf, fetchCalendar } from '@/lib/calendar'
import { getHighlightedEvents } from '@/lib/markdown'
import { ContentBlock, EventCalendarLabels } from '@/types/content'

export interface CalendarData {
  config: CalendarConfig
  highlights: HighlightedEvent[]
  buildSnapshot: CalendarSnapshot
  buildTime: string
}

// Loads the events of an event_calendar block at build time. The page also loads them in the browser, so a failure
// here only leaves the highlighted events in the static page.
export async function loadCalendar(block: ContentBlock): Promise<{ data: CalendarData; labels: EventCalendarLabels }> {
  const { calendar_id, title_words, event_types, venues, calendar_labels: labels } = block
  if (!calendar_id || !title_words || !event_types || !venues || !labels) {
    throw new Error('An event_calendar block must have calendar_id, title_words, event_types, venues and calendar_labels')
  }

  const now = new Date()
  const config: CalendarConfig = { calendarId: calendar_id, titleWords: title_words, eventTypes: event_types, venues, districtLabel: labels.district }
  const highlights = await getHighlightedEvents(dateOf(now.toISOString()))
  let buildSnapshot: CalendarSnapshot = { google: [], bookings: [] }
  try {
    buildSnapshot = await fetchCalendar(config, now)
  } catch (error) {
    console.warn('Could not load the calendar events:', error)
  }
  return { data: { config, highlights, buildSnapshot, buildTime: now.toISOString() }, labels }
}
