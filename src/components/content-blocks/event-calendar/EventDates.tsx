import { ReactNode } from 'react'
import { CalendarEvent, formatDate } from '@/lib/calendar'
import { EventCalendarLabels } from '@/types/content'
import { eventColour } from './eventColours'

interface EventDatesProps {
  events: CalendarEvent[]
  // Undefined when all dates are visible
  onShowMore?: () => void
  labels: EventCalendarLabels
  locale: string
  viewSwitch: ReactNode
  className: string
}

// Rows on a phone, tiles on wider screens
export default function EventDates({ events, onShowMore, labels, locale, viewSwitch, className }: EventDatesProps) {
  return (
    <section className={`pb-14 lg:pb-18 ${className}`} data-testid="event-dates">
      <div className="page-width flex items-center justify-between gap-4 mb-5">
        <h2 className="text-2xl md:text-4xl">{labels.dates_title}</h2>
        {viewSwitch}
      </div>
      <ul className="grid md:grid-cols-4 xl:grid-cols-8 gap-px">
        {events.map((event) => (
          <li
            key={event.id}
            className={`relative grid grid-cols-[5.5rem_4rem_minmax(0,1fr)] items-center md:flex md:flex-col md:items-stretch px-(--page-padding) py-3 md:px-5 md:py-6 md:min-h-80 ${eventColour(event)}`}
            data-testid="event-date"
            data-date={event.date}
            data-type={event.type?.id}
          >
            <time dateTime={event.date} className="contents">
              <span className="flex flex-col md:flex-row md:justify-between md:gap-2 text-sm md:text-base font-semibold">
                <span className="first-letter:uppercase">{formatDate(event.date, locale, { weekday: 'long' })}</span>
                <span className="first-letter:uppercase">{formatDate(event.date, locale, { month: 'short' })}</span>
              </span>
              <span className="font-display text-4xl md:text-[4.5rem] md:leading-none md:mt-3 md:mb-7">{formatDate(event.date, locale, { day: 'numeric' }).replace(/\D/g, '')}</span>
            </time>
            <div className="flex flex-col md:flex-1 min-w-0">
              <h3 className="text-lg leading-tight">{event.type ? event.type.label : event.title}</h3>
              {event.type?.show_name && <p className="font-semibold leading-snug">{event.title}</p>}
              {event.time && <p>{event.time}</p>}
              <p className="leading-snug">{event.place}</p>
              <p className="mt-1 md:mt-auto md:pt-5 text-[0.9375rem]">
                {event.url ? (
                  // The full tile is the link
                  <a href={event.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4 decoration-2 hover:no-underline after:absolute after:inset-0">
                    {labels.reserve}
                  </a>
                ) : labels.booking_later}
              </p>
            </div>
          </li>
        ))}
      </ul>
      {onShowMore && (
        <div className="page-width mt-5 md:mt-6">
          <button
            type="button"
            onClick={onShowMore}
            className="w-full md:w-auto min-h-14 px-7 border-3 border-charcoal font-display text-lg cursor-pointer hover:bg-charcoal hover:text-cream"
            data-testid="show-more-dates"
          >
            {labels.show_more}
          </button>
        </div>
      )}
    </section>
  )
}
