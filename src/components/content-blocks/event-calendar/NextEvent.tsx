import { CalendarEvent, addDays, daySuffix, formatDate } from '@/lib/calendar'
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

const DAY_SIZE = 'text-[clamp(9.5rem,27vw,27rem)]'
// The line above the day makes the day smaller: (height of the line + its margin) / line height of the day.
// Thus the date has the same height in all languages, and the page does not jump on a language switch
const DAY_SIZE_WITH_LINE_ABOVE = 'text-[calc(clamp(9.5rem,27vw,27rem)-(1.5rem*1.25+1rem)/0.8)] lg:text-[calc(clamp(9.5rem,27vw,27rem)-(clamp(1.75rem,2.7vw,2.75rem)*1.25+1.25rem)/0.86)]'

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
      : labels.next_later
  // The order of the date parts depends on the language, so the CMS has the texts above and below the day
  const dateText = (template: string) => template
    .replace('{month}', formatDate(date, locale, { month: 'long' }))
    .replace('{weekday}', formatDate(date, locale, { weekday: 'long' }))
    .replace('{time}', time ?? '')
    .trim()
    // The last two words stay together: "Monday 18:00"
    .replace(/ (?=\S+$)/, '\u00a0')
  const suffix = daySuffix(date, locale, labels.day_suffixes)
  const fullPlace = [place, address].filter(Boolean).join(', ')

  return (
    <section className="page-width grid lg:grid-cols-[5fr_7fr] lg:items-center gap-x-12 gap-y-6 pt-5 lg:pt-8 pb-12 lg:pb-16" data-testid="next-event">
      <p className="font-display">
        <time dateTime={date}>
          {labels.date_above && (
            <span className="block mb-4 lg:mb-5 text-2xl lg:text-[clamp(1.75rem,2.7vw,2.75rem)] leading-tight first-letter:uppercase">{dateText(labels.date_above)}</span>
          )}
          <span className={`block -ml-[0.03em] leading-[0.8] lg:leading-[0.86] ${labels.date_above ? DAY_SIZE_WITH_LINE_ABOVE : DAY_SIZE}`}>
            {Number(date.slice(8))}
            {/* Letters are small, a dot has the full size */}
            {/\p{L}/u.test(suffix) ? <span className="text-[0.3em] leading-none">{suffix}</span> : suffix}
          </span>
          <span className="block mt-5 lg:mt-3 text-2xl lg:text-[clamp(1.75rem,2.7vw,2.75rem)] leading-tight">
            {dateText(labels.date_below)}
          </span>
        </time>
      </p>
      <div>
        <h1 className="page-title">
          {heading.replace('{type}', type?.label ?? title)}
        </h1>
        <p className="mt-5 max-w-[56ch] text-lg lg:text-xl leading-relaxed">
          {type?.show_name && <strong className="font-semibold">{title}. </strong>}
          {fullPlace}.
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
