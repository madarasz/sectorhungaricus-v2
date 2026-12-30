import { CalendarEvent } from '@/lib/calendar'

const COLOURS = {
  gold: 'bg-gold text-charcoal',
  charcoal: 'bg-charcoal text-cream',
  red: 'bg-red text-cream',
}

// An event without a known type has a neutral colour
export function eventColour({ type }: CalendarEvent): string {
  return type ? COLOURS[type.colour] : 'bg-white text-charcoal'
}
