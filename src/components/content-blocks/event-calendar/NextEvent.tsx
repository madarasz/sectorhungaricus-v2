import { CalendarEvent, addDays, formatDate } from '@/lib/calendar'
import { DISCORD_INVITE_URL } from '@/lib/seo'
import { EventCalendarLabels } from '@/types/content'

interface NextEventProps {
  event?: CalendarEvent
  today: string
  labels: EventCalendarLabels
  locale: string
}

const BUTTON = 'inline-flex items-center justify-center min-h-14 px-7 font-display text-lg text-center hover:underline underline-offset-4'
const RED_BUTTON = `${BUTTON} bg-red text-cream`
const OUTLINE_BUTTON = `${BUTTON} border-3 border-charcoal`

export default function NextEvent({ event, today, labels, locale }: NextEventProps) {
  if (!event) {
    return (
      <section className="page-width pt-6 pb-14 lg:pb-20" data-testid="next-event">
        <h1 className="page-title mb-7">{labels.no_events}</h1>
        <a href={DISCORD_INVITE_URL} target="_blank" rel="noopener noreferrer" className={RED_BUTTON}>{labels.ask_discord}</a>
      </section>
    )
  }

  const { title, type, date, time, endTime, place, address, url } = event
  const heading = date === today
    ? labels.next_today
    : date === addDays(today, 1)
      ? labels.next_tomorrow
      : labels.next_date.replace('{weekday}', formatDate(date, locale, { weekday: 'long' }))
  const fullPlace = [place, address].filter(Boolean).join(', ')

  return (
    <section className="page-width grid lg:grid-cols-[5fr_7fr] lg:items-center gap-x-12 gap-y-6 pt-5 lg:pt-8 pb-12 lg:pb-16" data-testid="next-event">
      <p className="font-display">
        <time dateTime={date}>
          <span className="block -ml-[0.03em] text-[clamp(9.5rem,27vw,27rem)] leading-[0.8] lg:leading-[0.86]">{formatDate(date, locale, { day: 'numeric' }).replace(/\D/g, '')}</span>
          <span className="block mt-5 lg:mt-3 text-2xl lg:text-[clamp(2rem,3.2vw,3rem)] leading-tight first-letter:uppercase">
            {formatDate(date, locale, { month: 'long' })}, {formatDate(date, locale, { weekday: 'long' })}
          </span>
        </time>
      </p>
      <div>
        <h1 className="page-title">
          {heading}{time && ` ${labels.next_time.replace('{time}', time)}`}
        </h1>
        <p className="mt-5 max-w-[56ch] text-lg lg:text-xl leading-relaxed">
          {(!type || type.show_name) && <strong className="font-semibold">{title}. </strong>}
          {type ? labels.next_place.replace('{type}', type.label).replace('{place}', fullPlace) : `${fullPlace}.`}
          {endTime && ` ${labels.open_until.replace('{time}', endTime)}`}
          {type?.note && ` ${type.note}`}
          {!url && ` ${labels.booking_later}.`}
        </p>
        <div className="mt-7 flex flex-col md:flex-row gap-3.5">
          {url && <a href={url} target="_blank" rel="noopener noreferrer" className={RED_BUTTON} data-testid="next-event-reserve">{labels.reserve}</a>}
          <a href={DISCORD_INVITE_URL} target="_blank" rel="noopener noreferrer" className={url ? OUTLINE_BUTTON : RED_BUTTON}>{labels.ask_discord}</a>
        </div>
      </div>
    </section>
  )
}
