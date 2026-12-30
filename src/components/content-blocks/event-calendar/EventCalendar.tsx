'use client'

import { useEffect, useMemo, useState } from 'react'
import Switch from '@/components/Switch'
import { CalendarConfig, CalendarSnapshot, HighlightedEvent, buildCalendarEvents, dateOf, fetchCalendar } from '@/lib/calendar'
import { EventCalendarLabels } from '@/types/content'
import EventDates from './EventDates'
import EventHighlights from './EventHighlights'
import MonthView from './MonthView'
import NextEvent from './NextEvent'

const DATES_STEP = 8
const VIEW_PARAM = 'view'

type View = 'list' | 'month'

interface EventCalendarProps {
  config: CalendarConfig
  labels: EventCalendarLabels
  highlights: HighlightedEvent[]
  buildSnapshot: CalendarSnapshot
  buildTime: string
  locale: string
}

export default function EventCalendar({ config, labels, highlights, buildSnapshot, buildTime, locale }: EventCalendarProps) {
  // The first render must be equal to the static page, so it uses the time and the events of the build
  const [now, setNow] = useState(() => new Date(buildTime))
  const [snapshot, setSnapshot] = useState(buildSnapshot)
  const [view, setView] = useState<View>('list')
  const [shownDates, setShownDates] = useState(DATES_STEP)

  useEffect(() => {
    const current = new Date()
    setNow(current)
    if (new URLSearchParams(window.location.search).get(VIEW_PARAM) === 'month') setView('month')

    let active = true
    fetchCalendar(config, current, buildSnapshot.bookings)
      .then((fresh) => {
        if (active) setSnapshot(fresh)
      })
      // The page keeps the events of the build
      .catch((error) => console.warn('Could not refresh the calendar events:', error))
    return () => {
      active = false
    }
    // The config and the build snapshot come from the static page and do not change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const events = useMemo(() => buildCalendarEvents(snapshot, highlights, config, now), [snapshot, highlights, config, now])
  const today = dateOf(now.toISOString())
  const [next, ...later] = events
  const upcomingHighlights = highlights.filter(({ start }) => dateOf(start) >= today)

  function changeView(value: string) {
    setView(value as View)
    const params = new URLSearchParams(window.location.search)
    if (value === 'month') params.set(VIEW_PARAM, value)
    else params.delete(VIEW_PARAM)
    const query = params.toString()
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}`)
  }

  const isMonth = view === 'month'
  const viewSwitch = (
    <div className="hidden xl:block shrink-0">
      <Switch
        label={labels.dates_title}
        options={[{ value: 'list', label: labels.view_list }, { value: 'month', label: labels.view_month }]}
        value={view}
        onChange={changeView}
        testId="calendar-view-switch"
      />
    </div>
  )

  return (
    <div data-testid="event-calendar">
      <NextEvent event={next} today={today} labels={labels} locale={locale} />

      {next && isMonth && (
        <MonthView events={events} today={today} labels={labels} locale={locale} viewSwitch={viewSwitch} />
      )}
      {/* The month view is only for wide screens, so smaller screens always show the list */}
      {later.length > 0 && (
        <EventDates
          events={later.slice(0, shownDates)}
          onShowMore={later.length > shownDates ? () => setShownDates(shownDates + DATES_STEP) : undefined}
          labels={labels}
          locale={locale}
          viewSwitch={viewSwitch}
          className={isMonth ? 'xl:hidden' : ''}
        />
      )}

      {upcomingHighlights.length > 0 && (
        <EventHighlights events={upcomingHighlights} title={labels.highlights_title} locale={locale} />
      )}
    </div>
  )
}
