import { HighlightedEvent, dateOf, formatDate } from '@/lib/calendar'

interface EventHighlightsProps {
  events: HighlightedEvent[]
  title: string
  locale: string
}

export default function EventHighlights({ events, title, locale }: EventHighlightsProps) {
  return (
    <section className="bg-red text-cream py-12 lg:py-16" data-testid="event-highlights">
      <div className="page-width">
        <h2 className="text-2xl md:text-4xl mb-6">{title}</h2>
        <ul>
          {events.map(({ slug, title: name, start, url, city }) => (
            <li key={slug} className="relative grid lg:grid-cols-[13fr_5fr] lg:items-center gap-x-10 gap-y-2 py-5 lg:py-6 border-t-3 border-cream">
              <h3 className="text-[clamp(2.5rem,6.4vw,6rem)] leading-none">{city}</h3>
              <div>
                <p className="font-display text-xl lg:text-2xl">
                  <time dateTime={dateOf(start)}>{formatDate(dateOf(start), locale, { day: 'numeric', month: 'long', year: 'numeric' })}</time>
                </p>
                <a href={url} target="_blank" rel="noopener noreferrer" className="inline-block mt-1 text-lg underline underline-offset-4 hover:no-underline after:absolute after:inset-0">
                  {name}
                </a>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
