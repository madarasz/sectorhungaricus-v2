// Events of the calendar page: Google Calendar (regular events) and the CMS (highlighted events).
// Used at build time (events in the static page) and in the browser (refresh).

import { BCP_EVENT_URL, localDate, searchEvents } from './bcp'
import { fetchMetagamesEvents, metagamesEventUrl } from './metagames'
import { BookingSource, CalendarEventType, CalendarEventTypeId, CalendarVenue, DaySuffixes } from '@/types/content'

export const GOOGLE_CALENDAR_API_URL = 'https://www.googleapis.com/calendar/v3/calendars'
export const TIME_ZONE = 'Europe/Budapest'

// The API key works only for requests from this website. A build must send the address itself.
const API_KEY_REFERER = 'https://sectorhungaricus.hu/'
const DAYS_AHEAD = 180
const DAY_MS = 24 * 60 * 60 * 1000

export interface CalendarConfig {
  calendarId: string
  titleWords: string
  eventTypes: CalendarEventType[]
  venues: CalendarVenue[]
  // City name with the district of Budapest. Uses {city} and {district}
  districtLabel: string
}

// Event of the Google Calendar API, only the fields that the site uses
export interface GoogleApiEvent {
  id: string
  summary?: string
  description?: string
  location?: string
  // dateTime, or date for an event without a time
  start: { dateTime?: string; date?: string }
  end: { dateTime?: string; date?: string }
}

export interface GoogleEvent {
  id: string
  title: string
  location: string
  // ISO time, or YYYY-MM-DD for an event without a time
  start: string
  end: string
  // BCP event that the description links to
  bcpId?: string
}

// Page to reserve a seat, on BCP or on the website of the store
export interface Booking {
  source: BookingSource
  // Search text of the venue
  search: string
  url: string
  // YYYY-MM-DD and HH:MM in the time zone of the club
  date: string
  time?: string
}

export interface CalendarSnapshot {
  google: GoogleEvent[]
  bookings: Booking[]
}

export interface HighlightedEvent {
  slug: string
  title: string
  start: string
  url: string
  city: string
  type: CalendarEventTypeId
}

export interface CalendarEvent {
  id: string
  title: string
  // Undefined when the title has no known word
  type?: CalendarEventType
  // YYYY-MM-DD and HH:MM in the time zone of the club
  date: string
  time?: string
  endTime?: string
  // Short name of the place, and its address
  place: string
  address?: string
  // Page to reserve a seat. Undefined when the booking is not open yet.
  url?: string
}

const BCP_LINK = /bestcoastpairings\.com\/event\/([A-Za-z0-9]+)/

export function bcpIdOf(text: string | undefined): string | undefined {
  return text?.match(BCP_LINK)?.[1]
}

// Today in the time zone of the club, not of the visitor
export function dateOf(iso: string): string {
  return iso.includes('T') ? localDate(iso, TIME_ZONE) : iso
}

function timeOf(iso: string): string | undefined {
  if (!iso.includes('T')) return undefined
  return new Intl.DateTimeFormat('en-GB', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(iso))
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10)
}

function containsText(text: string, words: string): boolean {
  return text.toLowerCase().includes(words.toLowerCase())
}

export function findEventType(title: string, types: CalendarEventType[]): CalendarEventType | undefined {
  return types.find(({ words }) => words.some((word) => containsText(title, word)))
}

export function findVenue(location: string, venues: CalendarVenue[]): CalendarVenue | undefined {
  return venues.find((venue) => containsText(location, venue.location_words))
}

const ROMAN_DIGITS = [['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]] as const

export function toRoman(value: number): string {
  let rest = value
  return ROMAN_DIGITS.reduce((text, [digit, size]) => {
    const count = Math.floor(rest / size)
    rest -= count * size
    return text + digit.repeat(count)
  }, '')
}

// District in a postal code of Budapest: the second and the third digit of 1xxx
export function budapestDistrict(postalCode: string | undefined): number | undefined {
  const district = Number(postalCode?.match(/^1(\d\d)\d$/)?.[1])
  return district >= 1 && district <= 23 ? district : undefined
}

// Google writes "Name, City, Street, Postal code Country"
export function splitLocation(location: string, districtLabel: string): { name: string; city?: string; street?: string } {
  const [name = '', ...rest] = location.split(',').map((part) => part.trim()).filter(Boolean)
  const isPostalCode = (part: string) => /^\d{4}\s/.test(part)
  const [city, ...street] = rest.filter((part) => !isPostalCode(part))
  const district = budapestDistrict(rest.find(isPostalCode)?.slice(0, 4))
  return {
    name,
    city: city && district ? districtLabel.replace('{city}', city).replace('{district}', toRoman(district)) : city,
    street: street.join(', ') || undefined,
  }
}

// Title without emojis, which do not fit the headline font
function cleanTitle(title: string): string {
  return title.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim()
}

export function toGoogleEvent({ id, summary, description, location, start, end }: GoogleApiEvent): GoogleEvent | undefined {
  const startTime = start.dateTime ?? start.date
  const endTime = end.dateTime ?? end.date
  if (!startTime || !endTime) return undefined
  return { id, title: summary ?? '', location: location ?? '', start: startTime, end: endTime, bcpId: bcpIdOf(description) }
}

// BCP has more than one Contrast Phase event on some days, so its start time must be the same.
// On Metagames the text in the title is sufficient, and the time is only for a day with more than one event.
function findBooking(bookings: Booking[], venue: CalendarVenue | undefined, date: string, time?: string): Booking | undefined {
  const sameDay = bookings.filter((booking) =>
    booking.source === venue?.booking_source && booking.search === venue?.booking_search && booking.date === date)
  return sameDay.find((booking) => booking.time === time) ?? (venue?.booking_source === 'metagames' ? sameDay[0] : undefined)
}

function fromGoogle(event: GoogleEvent, bookings: Booking[], { eventTypes, venues, districtLabel }: CalendarConfig): CalendarEvent & { bcpId?: string; end: string } {
  const venue = findVenue(event.location, venues)
  const { name, city, street } = splitLocation(event.location, districtLabel)
  const date = dateOf(event.start)
  const time = timeOf(event.start)
  const booking = findBooking(bookings, venue, date, time)
  return {
    id: event.id,
    title: cleanTitle(event.title),
    type: findEventType(event.title, eventTypes),
    date,
    time,
    endTime: timeOf(event.end),
    place: venue?.name ?? [name, city].filter(Boolean).join(', '),
    address: venue ? [city, street].filter(Boolean).join(', ') || undefined : street,
    url: booking?.url ?? (event.bcpId ? `${BCP_EVENT_URL}/${event.bcpId}` : undefined),
    bcpId: bcpIdOf(booking?.url) ?? event.bcpId,
    end: event.end,
  }
}

// Events of both sources from today on, the first one first. An event that is in both sources is shown once.
export function buildCalendarEvents({ google, bookings }: CalendarSnapshot, highlights: HighlightedEvent[], config: CalendarConfig, now: Date): CalendarEvent[] {
  const today = dateOf(now.toISOString())
  const googleEvents = google
    .filter(({ title }) => containsText(title, config.titleWords))
    .map((event) => fromGoogle(event, bookings, config))
  const isFinished = (end: string) => end.includes('T') && new Date(end) <= now

  const merged = new Set<string>()
  const highlightEvents = highlights.flatMap((highlight): CalendarEvent[] => {
    const bcpId = bcpIdOf(highlight.url)
    const same = bcpId ? googleEvents.find((event) => event.bcpId === bcpId) : undefined
    if (same) merged.add(same.id)
    // Only Google has the end time of a highlighted event
    if (same && isFinished(same.end)) return []
    return [{
      id: highlight.slug,
      title: highlight.title,
      type: config.eventTypes.find(({ id }) => id === highlight.type),
      date: dateOf(highlight.start),
      time: timeOf(highlight.start),
      endTime: same?.endTime,
      place: same?.place || highlight.city,
      address: same?.address,
      url: highlight.url || undefined,
    }]
  })

  return [...googleEvents.filter(({ id, end }) => !merged.has(id) && !isFinished(end)), ...highlightEvents]
    .filter(({ date }) => date >= today)
    .map(({ id, title, type, date, time, endTime, place, address, url }) => ({ id, title, type, date, time, endTime, place, address, url }))
    .sort((a, b) => `${a.date} ${a.time ?? ''}`.localeCompare(`${b.date} ${b.time ?? ''}`))
}

// The first event of each type, so a new player sees a beginner event even if two club days come first.
// Other events fill the list when there are not enough types.
export function nextOfEachType(events: CalendarEvent[], count: number): CalendarEvent[] {
  const isFirst = (event: CalendarEvent) => !!event.type && events.find(({ type }) => type?.id === event.type?.id) === event
  const chosen = [...events.filter(isFirst), ...events.filter((event) => !isFirst(event))].slice(0, count)
  return events.filter((event) => chosen.includes(event))
}

function endOfPeriod(now: Date): Date {
  return new Date(now.getTime() + DAYS_AHEAD * DAY_MS)
}

export async function fetchGoogleEvents(calendarId: string, now: Date): Promise<GoogleEvent[]> {
  const key = process.env.NEXT_PUBLIC_GOOGLE_CALENDAR_API_KEY
  if (!key) throw new Error('NEXT_PUBLIC_GOOGLE_CALENDAR_API_KEY is not set')
  const query = new URLSearchParams({
    key,
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '250',
    // Also the events that finished today: buildCalendarEvents needs their end time to remove the highlighted event
    timeMin: new Date(now.getTime() - DAY_MS).toISOString(),
    timeMax: endOfPeriod(now).toISOString(),
  })
  // The browser sends its own Referer header, and it must not use an old answer (see bcpGet)
  const options: RequestInit = typeof window === 'undefined' ? { headers: { Referer: API_KEY_REFERER } } : { cache: 'no-store' }
  const response = await fetch(`${GOOGLE_CALENDAR_API_URL}/${encodeURIComponent(calendarId)}/events?${query}`, options)
  if (!response.ok) throw new Error(`Google Calendar request failed: ${response.status}`)
  const { items } = (await response.json()) as { items?: GoogleApiEvent[] }
  return (items ?? []).map(toGoogleEvent).filter((event) => event !== undefined)
}

async function fetchBookings(source: BookingSource, search: string, now: Date, end: Date): Promise<Booking[]> {
  // From the start of the day, because an event that is in progress also needs its link
  const today = dateOf(now.toISOString())
  if (source === 'metagames') {
    const events = await fetchMetagamesEvents(today, dateOf(end.toISOString()))
    return events
      .filter(({ title }) => containsText(title, search))
      .map(({ id, start }) => ({ source, search, url: metagamesEventUrl(id), date: start.slice(0, 10), time: start.slice(11, 16) || undefined }))
  }
  const events = await searchEvents(search, today, end.toISOString())
  return events.map(({ id, eventDate }) => ({ source, search, url: `${BCP_EVENT_URL}/${id}`, date: dateOf(eventDate), time: timeOf(eventDate) }))
}

// Reservation pages of the venues. When a reservation website fails, its earlier links stay.
export async function fetchVenueBookings(venues: CalendarVenue[], now: Date, earlier: Booking[] = []): Promise<Booking[]> {
  const bookings = await Promise.all(venues.map(async ({ booking_source: source, booking_search: search }) => {
    if (!source || !search) return []
    try {
      return await fetchBookings(source, search, now, endOfPeriod(now))
    } catch (error) {
      console.warn(`Could not load the reservation pages (${source}):`, error)
      return earlier.filter((booking) => booking.source === source && booking.search === search)
    }
  }))
  return bookings.flat()
}

// Fails when Google Calendar fails
export async function fetchCalendar({ calendarId, venues }: CalendarConfig, now: Date): Promise<CalendarSnapshot> {
  const [google, bookings] = await Promise.all([fetchGoogleEvents(calendarId, now), fetchVenueBookings(venues, now)])
  return { google, bookings }
}

// --- Dates on the page ---

// Date text in the language of the page. The date is YYYY-MM-DD, so the time zone of the visitor has no effect.
export function formatDate(date: string, locale: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`))
}

// Ending of the day number: "st" in "1st". The plural rules of the language select the text of the CMS
export function daySuffix(date: string, locale: string, suffixes: DaySuffixes): string {
  return suffixes[new Intl.PluralRules(locale, { type: 'ordinal' }).select(Number(date.slice(8))) as keyof DaySuffixes]
}

// First day of the month that is the given number of months after the date
export function monthStart(date: string, offset = 0): string {
  const [year, month] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1 + offset, 1)).toISOString().slice(0, 10)
}

// All days of the full weeks (Monday to Sunday) that contain the month
export function monthDays(month: string): string[] {
  const first = monthStart(month)
  const last = addDays(monthStart(month, 1), -1)
  const weekday = (date: string) => (new Date(date).getUTCDay() + 6) % 7
  const start = addDays(first, -weekday(first))
  const end = addDays(last, 6 - weekday(last))
  const count = Math.round((Date.parse(end) - Date.parse(start)) / DAY_MS) + 1
  return Array.from({ length: count }, (_, i) => addDays(start, i))
}
