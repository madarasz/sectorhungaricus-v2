'use client'

import Link from 'next/link'
import { formatDate, nextOfEachType } from '@/lib/calendar'
import type { CalendarData } from './loadCalendar'
import { useCalendarEvents } from './useCalendarEvents'

interface NextEventsProps {
  data: CalendarData
  title: string
  linkLabel: string
  count: number
  locale: string
}

export default function NextEvents({ data, title, linkLabel, count, locale }: NextEventsProps) {
  const { events } = useCalendarEvents(data)
  const calendarHref = `/${locale}/calendar/`

  return (
    <section className="bg-charcoal text-cream py-14 lg:py-18" data-testid="next-events">
      <div className="page-width">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 mb-6 lg:mb-8">
          <h2 className="text-[clamp(2.125rem,3.6vw,3.25rem)] leading-tight">{title}</h2>
          <Link href={calendarHref} className="inline-flex items-center min-h-11 font-semibold underline underline-offset-4 hover:no-underline">{linkLabel}</Link>
        </div>
        <ul>
          {nextOfEachType(events, count).map(({ id, date, time, type, title: name, place, address }) => (
            <li key={id} className="border-t-2 border-charcoal-light" data-testid="next-events-item" data-date={date} data-type={type?.id}>
              <Link
                href={calendarHref}
                className="group grid grid-cols-[7.75rem_minmax(0,1fr)] md:grid-cols-[12rem_minmax(0,1fr)] lg:grid-cols-[14rem_minmax(0,1fr)_minmax(0,1.2fr)] lg:items-center gap-x-4 lg:gap-x-6 py-5 lg:py-6"
              >
                <time dateTime={date}>
                  <span className="block font-display text-2xl leading-tight lg:text-[clamp(1.75rem,2.6vw,2.5rem)] text-gold first-letter:uppercase whitespace-nowrap">
                    {formatDate(date, locale, { month: 'short', day: 'numeric' })}
                  </span>
                  <span className="block mt-1 text-[0.9375rem] md:text-base first-letter:uppercase">
                    {[formatDate(date, locale, { weekday: 'long' }), time].filter(Boolean).join(' ')}
                  </span>
                </time>
                <div className="lg:contents">
                  <h3 className="text-xl lg:text-2xl leading-tight group-hover:underline underline-offset-4">
                    {type ? (type.show_name ? `${type.label}: ${name}` : type.label) : name}
                  </h3>
                  <p className="mt-1 lg:mt-0">{[place, address].filter(Boolean).join(', ')}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
