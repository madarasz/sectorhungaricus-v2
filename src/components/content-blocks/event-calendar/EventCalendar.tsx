'use client'

import { useEffect, useState } from 'react'
import Switch from '@/components/Switch'
import { dateOf } from '@/lib/calendar'
import { EventCalendarLabels } from '@/types/content'
import EventDates from './EventDates'
import EventHighlights from './EventHighlights'
import type { CalendarData } from './loadCalendar'
import MonthView from './MonthView'
import NextEvent from './NextEvent'
import { useCalendarEvents } from './useCalendarEvents'

const DATES_STEP = 8
const VIEW_PARAM = 'view'

type View = 'list' | 'month'

interface EventCalendarProps {
  data: CalendarData
  labels: EventCalendarLabels
  locale: string
}

export default function EventCalendar({ data, labels, locale }: EventCalendarProps) {
  const { events, today } = useCalendarEvents(data)
  const [view, setView] = useState<View>('month')
  const [shownDates, setShownDates] = useState(DATES_STEP)

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get(VIEW_PARAM) === 'list') setView('list')
  }, [])

  const [next, ...later] = events
  const upcomingHighlights = data.highlights.filter(({ start }) => dateOf(start) >= today)

  function changeView(value: string) {
    setView(value as View)
    const params = new URLSearchParams(window.location.search)
    if (value === 'list') params.set(VIEW_PARAM, value)
    else params.delete(VIEW_PARAM)
    const query = params.toString()
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}`)
  }

  // The list has no dates when there is only one event
  const isMonth = view === 'month' || later.length === 0
  const viewSwitch = later.length > 0 && (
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
