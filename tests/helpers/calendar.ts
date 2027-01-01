import type { Page } from '@playwright/test';
import { BCP_API_URL, type BcpSearchResult } from '@/lib/bcp';
import { addDays, dateOf, GOOGLE_CALENDAR_API_URL, TIME_ZONE, type CalendarConfig, type GoogleApiEvent } from '@/lib/calendar';
import { METAGAMES_RELAY_URL, type MetagamesEvent } from '@/lib/metagames';
import type { BookingSource, CalendarEventTypeId, CalendarVenue } from '@/types/content';
import { calendarBlock, highlightedEvents, type Locale } from './content';

// Google Calendar answers, so tests do not depend on the live calendar. A later call replaces the earlier answers.
export async function mockGoogleCalendar(page: Page, items: GoogleApiEvent[]) {
  await page.route(`${GOOGLE_CALENDAR_API_URL}/**`, (route) => route.fulfill({ json: { items } }));
}

export async function failGoogleCalendar(page: Page) {
  await page.route(`${GOOGLE_CALENDAR_API_URL}/**`, (route) => route.abort());
}

// Answers of the Netlify function, which the test server does not have
export async function mockMetagames(page: Page, events: MetagamesEvent[]) {
  await page.route(`**${METAGAMES_RELAY_URL}`, (route) => route.fulfill({ json: events }));
}

export async function mockBcpSearch(page: Page, data: BcpSearchResult[]) {
  await page.route(`${BCP_API_URL}/events?**`, (route) => route.fulfill({ json: { data } }));
}

export function calendarConfig(locale: Locale): CalendarConfig {
  const { calendar_id, title_words, event_types, venues, calendar_labels } = calendarBlock(locale);
  return { calendarId: calendar_id!, titleWords: title_words!, eventTypes: event_types!, venues: venues!, districtLabel: calendar_labels!.district };
}

export function venueWith(config: CalendarConfig, source: BookingSource): CalendarVenue {
  return config.venues.find(({ booking_source }) => booking_source === source)!;
}

// First day from today on without a highlighted event (CMS) on it or on the next days. The pages show the real highlighted
// events also when Google Calendar is a mock, so a test that expects fixed events must use such a day.
export function quietDay(daysAfter: number): string {
  const today = dateOf(new Date().toISOString());
  const busy = highlightedEvents(today).map(({ start }) => dateOf(start));
  let day = today;
  while (busy.some((date) => date >= day && date <= addDays(day, daysAfter))) day = addDays(day, 1);
  return day;
}

// Time offset of the club at noon of the date, for example "+01:00"
function offset(date: string): string {
  const name = new Intl.DateTimeFormat('en-US', { timeZone: TIME_ZONE, timeZoneName: 'longOffset' }).format(new Date(`${date}T12:00:00Z`));
  return name.slice(-6);
}

// Google event with a title that has the event type
export function googleEvent(config: CalendarConfig, type: CalendarEventTypeId, venue: CalendarVenue, date: string, time = '18:00'): GoogleApiEvent {
  const { words } = config.eventTypes.find(({ id }) => id === type)!;
  return {
    id: `${date}-${type}`,
    summary: `${config.titleWords} - ${words[0]}`,
    location: `${venue.location_words} Kft., Budapest, Test u 1, 1132 Magyarország`,
    start: { dateTime: `${date}T${time}:00${offset(date)}` },
    end: { dateTime: `${date}T22:00:00${offset(date)}` },
  };
}
