import { useEffect, useMemo, useState } from 'react'
import { CalendarEvent, buildCalendarEvents, dateOf, fetchGoogleEvents, fetchVenueBookings } from '@/lib/calendar'
import type { CalendarData } from './loadCalendar'

// Events of the build, then the current events. Today is in the time zone of the club.
export function useCalendarEvents({ config, highlights, buildSnapshot, buildTime }: CalendarData): { events: CalendarEvent[]; today: string } {
  // The first render must be equal to the static page, so it uses the time and the events of the build
  const [now, setNow] = useState(() => new Date(buildTime))
  const [snapshot, setSnapshot] = useState(buildSnapshot)

  useEffect(() => {
    const current = new Date()
    setNow(current)

    let active = true
    // The events do not wait for the reservation websites, which can be slow
    fetchGoogleEvents(config.calendarId, current)
      .then((google) => {
        if (active) setSnapshot((earlier) => ({ ...earlier, google }))
      })
      // The page keeps the events of the build
      .catch((error) => console.warn('Could not refresh the calendar events:', error))
    fetchVenueBookings(config.venues, current, buildSnapshot.bookings)
      .then((bookings) => {
        if (active) setSnapshot((earlier) => ({ ...earlier, bookings }))
      })
    return () => {
      active = false
    }
    // The config and the build snapshot come from the static page and do not change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const events = useMemo(() => buildCalendarEvents(snapshot, highlights, config, now), [snapshot, highlights, config, now])
  return { events, today: dateOf(now.toISOString()) }
}
