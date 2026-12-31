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

  test('the logo is not higher than the title, and only a phone has the buttons in two rows', async ({ page }) => {
    await page.goto('/hu/');
    const hero = page.getByTestId('banner').first();
    for (const width of [360, 390, 600, 768, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const title = (await hero.locator('h1').boundingBox())!;
      const logo = (await hero.locator('.banner-logo img').boundingBox())!;
      expect(logo.height, `logo at ${width}`).toBeLessThanOrEqual(title.height + 1);
      const [first, second] = await hero.locator('.banner-buttons a').evaluateAll((links) => links.map((link) => link.getBoundingClientRect().toJSON()));
      expect(second.top > first.bottom, `buttons at ${width}`).toBe(width < 768);
    }
  });

  test('the image row has no image that the screen crops at the side', async ({ page }) => {
    await page.goto('/hu/');
    const images = page.locator('.banner-images').last().locator('img');
    for (const width of [360, 390, 575, 600, 768, 1023, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      const boxes = await images.evaluateAll((all) => all.map((image) => image.getBoundingClientRect().toJSON()).filter((box) => box.width > 0));
      expect(boxes.length, `images at ${width}`).toBeGreaterThanOrEqual(2);
      for (const box of boxes) {
        expect(box.left, `left at ${width}`).toBeGreaterThanOrEqual(0);
        expect(box.right, `right at ${width}`).toBeLessThanOrEqual(width);
      }
    }
  });

  test('each link card ends with its link label', async ({ page }) => {
    await page.goto('/hu/');
    const { cards } = pageContentBlocks(HOME, 'hu').find(({ type }) => type === 'link_cards')!;
    const links = page.getByTestId('link-cards').getByRole('link');
    await expect(links).toHaveCount(cards!.length);
    for (const [index, { link, link_label }] of cards!.entries()) {
      await expect(links.nth(index)).toHaveAttribute('href', link);
      await expect(links.nth(index).getByTestId('link-card-label')).toHaveText(link_label);
    }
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
