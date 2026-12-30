import fs from 'fs';
import path from 'path';
import { test, expect } from './fixtures';
import { addDays, dateOf } from '@/lib/calendar';
import { calendarConfig, googleEvent, mockGoogleCalendar, venueWith } from './helpers/calendar';
import { fillTemplate, pageContentBlocks, readCollection, type Locale } from './helpers/content';

const HOME = 'welcome-to-sector-hungaricus';

test.describe('Home page', () => {
  test('next events show one event of each type first and link to the calendar', async ({ page }) => {
    const config = calendarConfig('en');
    const venue = venueWith(config, 'metagames');
    const today = dateOf(new Date().toISOString());
    const days = (['club-day', 'club-day', 'beginner', 'club-day', 'tournament'] as const).map((type, i) => ({ type, date: addDays(today, i + 1) }));
    await page.clock.setFixedTime(new Date(`${today}T11:00:00Z`));
    await mockGoogleCalendar(page, days.map(({ type, date }) => googleEvent(config, type, venue, date)));
    await page.goto('/en/');

    const { count } = pageContentBlocks(HOME, 'en').find(({ type }) => type === 'next_events')!;
    const items = page.getByTestId('next-events-item');
    await expect(items.first()).toHaveAttribute('data-date', days[0].date);
    await expect(items).toHaveCount(count!);
    await expect(page.locator(`[data-testid="next-events-item"][data-date="${days[2].date}"]`)).toHaveAttribute('data-type', 'beginner');
    await expect(items.first()).toContainText(fillTemplate(config.districtLabel, { city: 'Budapest', district: 'XIII' }));
    await expect(items.first().getByRole('link')).toHaveAttribute('href', '/en/calendar/');
  });

  test('phone: the logo is next to the title and the images are next to the buttons', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/hu/');
    const hero = page.getByTestId('banner').first();
    const box = async (selector: string) => (await hero.locator(selector).boundingBox())!;
    const [title, logo, buttons, images] = await Promise.all(['h1', '.banner-logo', '.banner-buttons', '.banner-images'].map(box));

    expect(logo.y).toBeLessThan(title.y + title.height);
    expect(logo.x).toBeGreaterThanOrEqual(title.x + title.width - 10);
    // The longest word of the title fits
    expect(await hero.locator('h1').evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
    expect(images.y).toBeLessThan(buttons.y + buttons.height);
    expect(images.x).toBeGreaterThanOrEqual(buttons.x + buttons.width - 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test('images and internal links of the blocks exist', async () => {
    for (const locale of ['en', 'hu'] as Locale[]) {
      const paths = [`/${locale}/calendar/`, ...readCollection('subpages', locale).map(({ data }) => `/${locale}/${data.game}/${data.slug}/`)];
      for (const { images = [], buttons = [], cards = [] } of pageContentBlocks(HOME, locale)) {
        for (const { image } of [...images, ...cards]) {
          expect(fs.existsSync(path.join(process.cwd(), 'public', image)), image).toBe(true);
        }
        for (const { link } of [...buttons, ...cards]) {
          if (link.startsWith('/')) expect(paths).toContain(link);
        }
      }
    }
  });
});
