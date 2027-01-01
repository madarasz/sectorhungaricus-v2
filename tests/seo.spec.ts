import { test, expect } from './fixtures';
import { composeTitle } from '@/lib/seo';
import { pageData, readCollection, subpageData, type Locale } from './helpers/content';
import { buildPageMetadata } from '@/lib/seo';
import { SOCIAL_IMAGE } from '@/lib/socialImage';

test.describe('SEO metadata', () => {
  test('homepage has keyword-rich title and canonical', async ({ page }) => {
    const home = pageData('welcome-to-sector-hungaricus', 'en');
    await page.goto('/en/');
    await expect(page).toHaveTitle(composeTitle(home.metaTitle, home.title));
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/en\/$/);
    await expect(page.locator('link[rel="alternate"][hreflang="hu-HU"]')).toHaveCount(1);
  });

  test('Kill Team landing page targets the keywords', async ({ page }) => {
    const subpage = subpageData('kill-team-what-is-kill-team', 'en') as Record<string, string>;
    await page.goto('/en/kill-team/what-is-kill-team/');
    await expect(page).toHaveTitle(subpage.metaTitle);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', subpage.metaDescription);
  });

  test('social previews use the language of the URL', async ({ request }) => {
    for (const locale of ['en', 'hu'] as Locale[]) {
      const subpage = readCollection('subpages', locale)[0].data;
      const path = `/${locale}/${subpage.game}/${subpage.slug}/`;
      const html = await (await request.get(path)).text();
      const og = (property: string) =>
        html.match(new RegExp(`<meta property="og:${property}" content="([^"]*)"`))?.[1];

      expect(html).toMatch(new RegExp(`<html[^>]* lang="${locale}"`));
      expect(og('locale')).toMatch(new RegExp(`^${locale}_`));
      expect(og('url')).toMatch(new RegExp(`${path}$`));
      expect(og('image:width')).toBe(String(SOCIAL_IMAGE.width));
      expect(og('image:height')).toBe(String(SOCIAL_IMAGE.height));
    }
  });

  test('language switch changes the language of the HTML', async ({ page }) => {
    await page.goto('/en/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.getByTestId('desktop-language-switch').getByRole('button', { name: 'HU' }).click();
    await expect(page).toHaveURL(/\/hu\/$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'hu');
  });

  test('a page without a description stops the build', () => {
    const page = { locale: 'hu' as Locale, path: '/x/', title: 'x' };
    expect(() => buildPageMetadata(page)).toThrow('metaDescription');
    expect(buildPageMetadata({ ...page, description: 'y' }).openGraph?.description).toBe('y');
  });

  test('Organization JSON-LD is present', async ({ page }) => {
    await page.goto('/en/');
    const blocks = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    expect(blocks.join(' ')).toContain('SportsOrganization');
  });

  test('sitemap and robots are served', async ({ page }) => {
    const sitemap = await page.request.get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain('kill-team');

    const robots = await page.request.get('/robots.txt');
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain('Sitemap');
  });
});
