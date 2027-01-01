import { test, expect } from './fixtures';
import { Locale, pageContentBlocks, pageData } from './helpers/content';

test.describe('Language Tests', () => {
  for (const locale of ['hu', 'en'] as Locale[]) {
    test(`${locale} page displays texts from the content files`, async ({ page }) => {
      // Set desktop viewport to ensure navigation texts are visible
      await page.setViewportSize({ width: 1280, height: 720 });
      await page.goto(`/${locale}/`);

      // Navigation and footer texts are page titles - use first() to avoid strict mode violations
      await expect(page.getByText(pageData('calendar', locale).title, { exact: true }).first()).toBeVisible();
      await expect(page.getByText(pageData('about-us', locale).title, { exact: true }).first()).toBeVisible();

      // Homepage content
      const blocks = pageContentBlocks('welcome-to-sector-hungaricus', locale);
      const [hero] = blocks;
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(hero.title!);
      for (const { label, link } of hero.buttons!) {
        await expect(page.getByTestId('banner').first().getByRole('link', { name: label })).toHaveAttribute('href', link);
      }
      for (const { title, link } of blocks.find(({ type }) => type === 'link_cards')!.cards!) {
        const card = page.getByTestId('link-cards').locator('li').filter({ hasText: title });
        await expect(card.getByRole('link')).toHaveAttribute('href', link);
      }
    });
  }
});
