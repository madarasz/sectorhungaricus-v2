import { test, expect } from '@playwright/test';
import { BCP_EVENT_URL } from '@/lib/bcp';
import { budapestDistrict, buildCalendarEvents, dateOf, daySuffix, findEventType, monthDays, monthStart, nextOfEachType, splitLocation, toGoogleEvent, toRoman, type Booking, type GoogleApiEvent, type HighlightedEvent } from '@/lib/calendar';
import { fillTemplate } from './helpers/content';
import { calendarConfig, googleEvent, venueWith } from './helpers/calendar';

// Pure logic of the event calendar, tested without a page

const config = calendarConfig('en');
const shopVenue = venueWith(config, 'metagames');
const bcpVenue = venueWith(config, 'bcp');
const NOW = new Date('2027-01-10T12:00:00Z');

function build(items: GoogleApiEvent[], { highlights = [], bookings = [], now = NOW }: { highlights?: HighlightedEvent[]; bookings?: Booking[]; now?: Date } = {}) {
  return buildCalendarEvents({ google: items.map((item) => toGoogleEvent(item)!), bookings }, highlights, config, now);
}

test.describe('Event calendar logic', () => {
  test('finds the event type from the words in the title', () => {
    for (const locale of ['en', 'hu'] as const) {
      const { eventTypes } = calendarConfig(locale);
      // Real titles of the club calendar
      for (const [title, type] of [
        ['Kill Team - Contrast Phase Club/Gameday', 'club-day'],
        ['Kill Team - Meta Klub Nap', 'club-day'],
        ['Kill Team - Meta Kezdő Nap', 'beginner'],
        ['Kill Team kezdőnap - Contrast Phase', 'beginner'],
        ['⚔️ Kill Team Verseny ⚔️ - Ordo Arrabona #3, Győr', 'tournament'],
        ['Kill Team', undefined],
      ] as const) {
        expect(findEventType(title, eventTypes)?.id, title).toBe(type);
      }
    }
  });

  test('shows only events with the required text, from today on, sorted by time', () => {
    const events = build([
      googleEvent(config, 'club-day', shopVenue, '2027-01-12'),
      googleEvent(config, 'beginner', shopVenue, '2027-01-10'),
      // Started before today and not finished, for example a league
      { ...googleEvent(config, 'league', shopVenue, '2027-01-02'), end: { dateTime: '2027-01-30T20:00:00+01:00' } },
      // Finished today
      { ...googleEvent(config, 'tournament', shopVenue, '2027-01-10', '08:00'), end: { dateTime: '2027-01-10T10:00:00+01:00' } },
      { ...googleEvent(config, 'club-day', shopVenue, '2027-01-11'), summary: 'Age of Sigmar - Club' },
    ]);
    expect(events.map(({ date, type }) => [date, type?.id])).toEqual([['2027-01-10', 'beginner'], ['2027-01-12', 'club-day']]);
    expect(events[0]).toMatchObject({ time: '18:00', endTime: '22:00', place: shopVenue.name, address: `${fillTemplate(config.districtLabel, { city: 'Budapest', district: 'XIII' })}, Test u 1` });
  });

  test('uses the time zone of the club for dates', () => {
    expect(dateOf('2027-01-10T22:59:00Z')).toBe('2027-01-10');
    expect(dateOf('2027-01-10T23:00:00Z')).toBe('2027-01-11');
    // Summer time
    expect(dateOf('2027-06-10T22:00:00Z')).toBe('2027-06-11');
    expect(build([googleEvent(config, 'club-day', shopVenue, '2027-01-10')], { now: new Date('2027-01-10T23:30:00Z') })).toEqual([]);
  });

  test('keeps an event without a time for the full day', () => {
    const [event] = build([{ ...googleEvent(config, 'club-day', shopVenue, '2027-01-10'), start: { date: '2027-01-10' }, end: { date: '2027-01-11' } }]);
    expect(event).toMatchObject({ date: '2027-01-10', time: undefined, endTime: undefined });
  });

  test('finds the reservation page: event of the venue on the same day, or the link in the description', () => {
    const booking = (source: 'bcp' | 'metagames', url: string, time: string): Booking =>
      ({ source, search: (source === 'bcp' ? bcpVenue : shopVenue).booking_search!, url, date: '2027-01-14', time });
    const bookings = [
      booking('bcp', `${BCP_EVENT_URL}/other`, '17:00'),
      booking('bcp', `${BCP_EVENT_URL}/same`, '18:00'),
      booking('metagames', 'shop-early', '10:00'),
      booking('metagames', 'shop-same', '18:00'),
    ];
    const link = `<a href="${BCP_EVENT_URL}/described">BCP</a>`;
    const url = (item: GoogleApiEvent) => build([item], { bookings })[0].url;

    const bcpEvent = googleEvent(config, 'club-day', bcpVenue, '2027-01-14');
    expect(url({ ...bcpEvent, description: link })).toBe(`${BCP_EVENT_URL}/same`);
    // BCP needs the same start time
    expect(url(googleEvent(config, 'club-day', bcpVenue, '2027-01-14', '19:00'))).toBeUndefined();
    // Metagames needs the same day, the start time is only for two events on one day
    expect(url(googleEvent(config, 'club-day', shopVenue, '2027-01-14'))).toBe('shop-same');
    expect(url(googleEvent(config, 'club-day', shopVenue, '2027-01-14', '19:00'))).toBe('shop-early');
    // The booking is not open yet
    expect(url(googleEvent(config, 'club-day', bcpVenue, '2027-01-21'))).toBeUndefined();
    expect(url(googleEvent(config, 'club-day', shopVenue, '2027-01-21'))).toBeUndefined();
    // Another place
    expect(url({ ...bcpEvent, location: 'Shop, Győr', description: link })).toBe(`${BCP_EVENT_URL}/described`);
  });

  test('shows an event of both sources once, with the title from the CMS', () => {
    const highlight: HighlightedEvent = { slug: 'cup', title: 'Cup', start: '2027-01-23T09:00:00.000Z', url: `${BCP_EVENT_URL}/cup1`, city: 'Győr', type: 'tournament' };
    const google = {
      ...googleEvent(config, 'tournament', shopVenue, '2027-01-23', '10:00'),
      location: 'Shop, Győr, Fő u. 2, 9022 Magyarország',
      description: highlight.url,
    };
    expect(build([google], { highlights: [highlight] })).toMatchObject([
      { title: 'Cup', time: '10:00', endTime: '22:00', place: 'Shop, Győr', address: 'Fő u. 2', url: highlight.url, type: { id: 'tournament' } },
    ]);
    expect(build([google], { highlights: [{ ...highlight, url: `${BCP_EVENT_URL}/cup2` }] })).toHaveLength(2);
    expect(build([], { highlights: [highlight] })).toMatchObject([{ place: 'Győr', address: undefined }]);
  });

  test('removes a highlighted event after its Google end time', () => {
    const highlight: HighlightedEvent = { slug: 'cup', title: 'Cup', start: '2027-01-23T09:00:00.000Z', url: `${BCP_EVENT_URL}/cup1`, city: 'Győr', type: 'tournament' };
    // Ends at 22:00 in Budapest
    const google = { ...googleEvent(config, 'tournament', shopVenue, '2027-01-23', '10:00'), description: highlight.url };
    const at = (time: string) => build([google], { highlights: [highlight], now: new Date(`2027-01-23T${time}:00Z`) });
    expect(at('20:59')).toHaveLength(1);
    expect(at('21:00')).toEqual([]);
  });

  test('reads the parts of a Google location, with the district only in Budapest', () => {
    const label = '{city} {district}. district';
    expect(splitLocation('Klub, Budapest, Kresz Géza u 36, 1132 Magyarország', label)).toEqual({ name: 'Klub', city: 'Budapest XIII. district', street: 'Kresz Géza u 36' });
    expect(splitLocation('Shop, Győr, Kiss János u. 2, 9022 Magyarország', label)).toEqual({ name: 'Shop', city: 'Győr', street: 'Kiss János u. 2' });
    expect(splitLocation('Klub, Budapest', label)).toEqual({ name: 'Klub', city: 'Budapest', street: undefined });
    expect(splitLocation('', label)).toEqual({ name: '', city: undefined, street: undefined });
  });

  test('reads the district from the postal code', () => {
    expect(['1011', '1086', '1115', '1239', '1007', '1999', '9022', undefined].map(budapestDistrict)).toEqual([1, 8, 11, 23, undefined, undefined, undefined, undefined]);
    expect([1, 4, 8, 9, 13, 14, 19, 23].map(toRoman)).toEqual(['I', 'IV', 'VIII', 'IX', 'XIII', 'XIV', 'XIX', 'XXIII']);
  });

  test('finds the first event of each type, and fills the list with other events', () => {
    const events = build([
      googleEvent(config, 'club-day', shopVenue, '2027-01-11'),
      googleEvent(config, 'club-day', shopVenue, '2027-01-12'),
      googleEvent(config, 'beginner', shopVenue, '2027-01-13'),
      googleEvent(config, 'club-day', shopVenue, '2027-01-14'),
      googleEvent(config, 'tournament', shopVenue, '2027-01-15'),
    ]);
    const days = (count: number, list = events) => nextOfEachType(list, count).map(({ date }) => date.slice(-2));
    expect(days(3)).toEqual(['11', '13', '15']);
    expect(days(4)).toEqual(['11', '12', '13', '15']);
    expect(days(3, events.slice(0, 2))).toEqual(['11', '12']);
    expect(days(3, [])).toEqual([]);
  });

  test('day number has the ending of its English ordinal group', () => {
    const suffixes = { one: 'st', two: 'nd', few: 'rd', other: 'th' };
    const days = monthDays('2027-01-01').filter((day) => day.startsWith('2027-01'));
    const special: Record<number, string> = { 1: 'st', 2: 'nd', 3: 'rd', 21: 'st', 22: 'nd', 23: 'rd', 31: 'st' };
    expect(days.map((day) => daySuffix(day, 'en', suffixes))).toEqual(days.map((_, i) => special[i + 1] ?? 'th'));
  });

  test('builds full weeks of a month from Monday', () => {
    const january = monthDays('2027-01-01');
    expect(january).toHaveLength(35);
    expect([january[0], january[34]]).toEqual(['2026-12-28', '2027-01-31']);
    // Starts on Monday and has 28 days
    expect(monthDays('2027-02-01')).toHaveLength(28);
    // The change to summer time is in this month
    expect(new Set(monthDays('2027-03-01')).size).toBe(35);
    expect(monthStart('2026-12-31', 1)).toBe('2027-01-01');
    expect(monthStart('2027-01-31', -1)).toBe('2026-12-01');
  });
});
