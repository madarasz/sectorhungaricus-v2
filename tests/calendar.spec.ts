import { test, expect } from './fixtures';
import type { Page } from './fixtures';
import { BCP_EVENT_URL } from '@/lib/bcp';
import { METAGAMES_RELAY_URL, metagamesEventUrl } from '@/lib/metagames';
import { addDays, buildCalendarEvents, daySuffix, toGoogleEvent, type CalendarEvent } from '@/lib/calendar';
import { calendarBlock, fillTemplate, highlightedEvents, markdownHeadings, markdownListTerms, pageContentBlocks, type Locale } from './helpers/content';
import { calendarConfig, failGoogleCalendar, googleEvent, mockBcpSearch, mockGoogleCalendar, mockMetagames, quietDay, venueWith } from './helpers/calendar';

const LIST_STEP = 8;

// Opens the calendar at noon of a day without highlighted events on it and on the next day, with 12 events from tomorrow on. The first one has a BCP event, the second one a Metagames event.
async function openCalendar(page: Page, locale: Locale, query = ''): Promise<{ events: CalendarEvent[]; today: string }> {
  const config = calendarConfig(locale);
  const today = quietDay(1);
  const now = new Date(`${today}T11:00:00Z`);
  const bcpVenue = venueWith(config, 'bcp');
  const metagames = venueWith(config, 'metagames');
  const items = Array.from({ length: 12 }, (_, i) =>
    googleEvent(config, i % 3 === 1 ? 'beginner' : 'club-day', i % 2 ? metagames : bcpVenue, addDays(today, 1 + i * 3)));
  const booking = { id: 'bcpTest1', eventDate: new Date(items[0].start.dateTime!).toISOString() };

  const shopEvent = { id: 9001, title: `${metagames.booking_search} test`, start: items[1].start.dateTime!.slice(0, 16) };

  await page.clock.setFixedTime(now);
  await mockGoogleCalendar(page, items);
  await mockBcpSearch(page, [booking]);
  await mockMetagames(page, [{ id: 9000, title: 'Other game', start: shopEvent.start }, shopEvent]);
  await page.goto(`/${locale}/calendar/${query}`);

  const snapshot = {
    google: items.map((item) => toGoogleEvent(item)!),
    bookings: [
      { source: 'bcp' as const, search: bcpVenue.booking_search!, url: `${BCP_EVENT_URL}/${booking.id}`, date: items[0].start.dateTime!.slice(0, 10), time: '18:00' },
      { source: 'metagames' as const, search: metagames.booking_search!, url: metagamesEventUrl(shopEvent.id), date: shopEvent.start.slice(0, 10), time: '18:00' },
    ],
  };
  return { events: buildCalendarEvents(snapshot, highlightedEvents(today), config, now), today };
}

test.describe('Calendar Page Tests', () => {
  test('shows the next event, the next dates and the reservation links', async ({ page }) => {
    const labels = calendarBlock('en').calendar_labels!;
    const { events: [next, ...later] } = await openCalendar(page, 'en', '?view=list');

    const nextEvent = page.getByTestId('next-event');
    await expect(page.getByTestId('next-event-reserve')).toHaveAttribute('href', next.url!);
    await expect(nextEvent.locator('time')).toHaveAttribute('datetime', next.date);
    await expect(nextEvent.locator('time')).toContainText(next.time!);
    await expect(nextEvent.locator('time')).toContainText(`${Number(next.date.slice(8))}${daySuffix(next.date, 'en', labels.day_suffixes)}`);
    await expect(nextEvent.getByRole('heading', { level: 1 })).toHaveText(fillTemplate(labels.next_tomorrow, { type: next.type!.label }));
    await expect(nextEvent.getByRole('link', { name: labels.ask_discord })).toBeVisible();

    // Both kinds of reservation pages, and dates without one
    expect(later.some(({ url }) => url?.startsWith('https://www.metagames.hu/'))).toBe(true);
    expect(later.some(({ url }) => !url)).toBe(true);
    const dates = page.getByTestId('event-date');
    await expect(dates).toHaveCount(LIST_STEP);
    for (const [i, event] of later.slice(0, LIST_STEP).entries()) {
      const date = dates.nth(i);
      await expect(date).toHaveAttribute('data-date', event.date);
      await expect(date).toContainText(event.type!.label);
      await expect(date).toContainText(event.place);
      if (event.url) await expect(date.getByRole('link', { name: labels.reserve })).toHaveAttribute('href', event.url);
      else await expect(date).toContainText(labels.booking_later);
    }

    await page.getByTestId('show-more-dates').click();
    await expect(dates).toHaveCount(Math.min(later.length, 2 * LIST_STEP));
  });

  test('month view is the default on desktop, and the list view is in the URL', async ({ page }) => {
    const { events } = await openCalendar(page, 'en');
    await page.setViewportSize({ width: 1440, height: 900 });
    const month = page.getByTestId('month-view');
    const viewSwitch = page.getByTestId('calendar-view-switch').filter({ visible: true });

    await expect(month).toBeVisible();
    await expect(page).toHaveURL(/\/calendar\/$/);
    await expect(page.getByTestId('event-dates')).toBeHidden();
    await expect(month.locator(`[data-date="${events[1].date}"]`).getByTestId('month-event').first()).toContainText(events[1].type!.label);

    const firstDay = month.locator('ol > li').first();
    const before = await firstDay.getAttribute('data-date');
    await page.getByTestId('next-month').click();
    await expect(firstDay).not.toHaveAttribute('data-date', before!);
    await page.getByTestId('previous-month').click();
    await expect(firstDay).toHaveAttribute('data-date', before!);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(month).toBeHidden();
    await expect(page.getByTestId('event-dates')).toBeVisible();

    await page.setViewportSize({ width: 1440, height: 900 });
    await viewSwitch.locator('[data-value="list"]').click();
    await expect(page).toHaveURL(/\?view=list$/);
    await page.reload();
    await expect(month).toBeHidden();
    await expect(page.getByTestId('event-dates')).toBeVisible();

    await viewSwitch.locator('[data-value="month"]').click();
    await expect(month).toBeVisible();
    await expect(page).toHaveURL(/\/calendar\/$/);
  });

  test('phone page shows the highlighted events and the text from the CMS', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    const { today } = await openCalendar(page, 'hu');

    const highlights = page.getByTestId('event-highlights');
    const expected = highlightedEvents(today);
    await expect(highlights.locator('li')).toHaveCount(expected.length);
    for (const { title, city, url } of expected) {
      const row = highlights.locator('li').filter({ has: page.getByRole('heading', { name: title, exact: true }) });
      await expect(row.getByRole('link', { name: title, exact: true })).toHaveAttribute('href', url);
      await expect(row).toContainText(city);
    }

    const text = pageContentBlocks('calendar', 'hu').filter(({ type }) => type === 'text_block').map(({ content }) => content).join('\n');
    for (const heading of markdownHeadings(text, 3)) {
      await expect(page.getByTestId('text-block').getByRole('heading', { name: heading })).toBeVisible();
    }
    for (const term of markdownListTerms(text)) {
      await expect(page.locator('strong').filter({ hasText: term }).first()).toBeVisible();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test('text groups are three columns on desktop, two and a wide one on a tablet, and one column on a phone', async ({ page }) => {
    await openCalendar(page, 'hu');
    const text = pageContentBlocks('calendar', 'hu').find(({ style }) => style === 'columns')!.content!;
    const groups = text.split(/^---$/m).map((group) => markdownHeadings(group, 3));
    expect(groups).toHaveLength(3);
    const columns = page.locator('[data-style="columns"]').getByTestId('text-column');
    for (const [i, headings] of groups.entries()) await expect(columns.nth(i).locator('h3')).toHaveText(headings);

    const boxes = async (width: number) => {
      await page.setViewportSize({ width, height: 900 });
      return columns.evaluateAll((all) => all.map((column) => column.getBoundingClientRect().toJSON()));
    };
    let [first, second, third] = await boxes(1440);
    expect([second.top, third.top]).toEqual([first.top, first.top]);
    [first, second, third] = await boxes(768);
    expect(second.top).toBe(first.top);
    expect(third.top).toBeGreaterThan(first.bottom);
    expect(third.width).toBeGreaterThan(first.width + second.width);
    [first, second, third] = await boxes(360);
    expect(second.top).toBeGreaterThan(first.bottom);
    expect(third.top).toBeGreaterThan(second.bottom);
  });

  test('shows the Google events before a slow reservation website answers', async ({ page }) => {
    const config = calendarConfig('en');
    const today = quietDay(1);
    await page.clock.setFixedTime(new Date(`${today}T11:00:00Z`));
    await mockGoogleCalendar(page, [googleEvent(config, 'club-day', venueWith(config, 'metagames'), addDays(today, 1))]);
    // No answer
    await page.route(`**${METAGAMES_RELAY_URL}`, () => {});
    await page.goto('/en/calendar/');
    await expect(page.getByTestId('next-event').locator('time')).toHaveAttribute('datetime', addDays(today, 1));
  });

  test('page keeps its content when Google Calendar fails', async ({ page }) => {
    await failGoogleCalendar(page);
    const failed = page.waitForEvent('requestfailed', (request) => request.url().includes('googleapis.com'));
    await page.goto('/en/calendar/');
    await failed;
    await expect(page.getByTestId('next-event').getByRole('heading', { level: 1 })).toBeVisible();
  });
});
