import { ReactNode, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons'
import { CalendarEvent, formatDate, monthDays, monthStart } from '@/lib/calendar'
import { EventCalendarLabels } from '@/types/content'
import { eventColour } from './eventColours'

interface MonthViewProps {
  // At least one event
  events: CalendarEvent[]
  today: string
  labels: EventCalendarLabels
  locale: string
  viewSwitch: ReactNode
}

const ARROW_BUTTON = 'grid place-items-center size-12 border-3 border-charcoal cursor-pointer hover:bg-charcoal hover:text-cream disabled:opacity-30 disabled:pointer-events-none'

export default function MonthView({ events, today, labels, locale, viewSwitch }: MonthViewProps) {
  const [selectedMonth, setMonth] = useState<string>()
  // The next event is above the calendar, so the first month is the month of the event after it.
  // It follows the events that the browser loads, until the visitor selects a month
  const month = selectedMonth ?? monthStart((events[1] ?? events[0]).date)
  const days = monthDays(month)

  return (
    <section className="page-width hidden xl:block pb-18" data-testid="month-view">
      <div className="flex items-center gap-6 mb-4">
        <h2 className="text-4xl first-letter:uppercase" aria-live="polite">{formatDate(month, locale, { month: 'long', year: 'numeric' })}</h2>
        <div className="flex gap-2 mr-auto">
          <button type="button" aria-label={labels.previous_month} disabled={month <= monthStart(today)} onClick={() => setMonth(monthStart(month, -1))} className={ARROW_BUTTON} data-testid="previous-month">
            <FontAwesomeIcon icon={faChevronLeft} />
          </button>
          <button type="button" aria-label={labels.next_month} disabled={month >= monthStart(events[events.length - 1].date)} onClick={() => setMonth(monthStart(month, 1))} className={ARROW_BUTTON} data-testid="next-month">
            <FontAwesomeIcon icon={faChevronRight} />
          </button>
        </div>
        {viewSwitch}
      </div>
      <div className="grid grid-cols-7" aria-hidden="true">
        {days.slice(0, 7).map((day) => (
          <span key={day} className="block px-4 py-2 font-semibold first-letter:uppercase">{formatDate(day, locale, { weekday: 'long' })}</span>
        ))}
      </div>
      <ol className="grid grid-cols-7 gap-0.5 p-0.5 bg-charcoal">
        {days.map((day) => {
          const dayEvents = events.filter(({ date }) => date === day)
          const otherMonth = monthStart(day) !== month
          return (
            <li key={day} className={`flex flex-col min-h-32 ${dayEvents.length ? eventColour(dayEvents[0]) : 'bg-background'}`} data-date={day}>
              <time dateTime={day} className={`px-4 pt-2.5 pb-1 font-display text-3xl ${!dayEvents.length && (otherMonth || day < today) ? 'text-charcoal/45' : ''}`}>
                {formatDate(day, locale, { day: 'numeric' }).replace(/\D/g, '')}
              </time>
              {dayEvents.map((event) => (
                <div key={event.id} className={`relative flex-1 flex flex-col justify-end px-4 pt-1 pb-3 ${eventColour(event)}`} data-testid="month-event">
                  <h3 className="text-lg leading-tight">
                    {event.url ? (
                      <a href={event.url} target="_blank" rel="noopener noreferrer" className="hover:underline underline-offset-4 after:absolute after:inset-0">
                        {event.type ? event.type.label : event.title}
                      </a>
                    ) : event.type ? event.type.label : event.title}
                  </h3>
                  <p className="mt-1 text-sm leading-snug">
                    {[event.type?.show_name && event.title, event.time, event.place].filter(Boolean).join(', ')}
                  </p>
                </div>
              ))}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
