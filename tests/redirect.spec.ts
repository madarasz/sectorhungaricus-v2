import { test, expect } from './fixtures';
import { siteSettings, type Locale } from './helpers/content';

const LOCALES: Locale[] = ['hu', 'en'];

// The rules of public/_redirects. `next dev` does not read them
test.describe('Locale redirects', () => {
  test.skip(!!process.env.E2E_DEV_SERVER, 'next dev does not use public/_redirects');

  const cases: Array<{ name: string; path: string; language?: string; cookie?: Locale; target: string }> = [
    { name: 'Hungarian browser', path: '/', language: 'hu-HU,hu;q=0.9,en;q=0.8', target: '/hu/' },
    { name: 'English browser', path: '/', language: 'en-US,en;q=0.9,hu;q=0.8', target: '/en/' },
    { name: 'other language', path: '/', language: 'de-DE,de;q=0.9,en;q=0.8', target: '/hu/' },
    { name: 'no language', path: '/', target: '/hu/' },
    { name: 'saved Hungarian in an English browser', path: '/', language: 'en-US', cookie: 'hu', target: '/hu/' },
    { name: 'saved English in a Hungarian browser', path: '/', language: 'hu-HU', cookie: 'en', target: '/en/' },
    { name: 'query', path: '/?utm_source=test', language: 'en-US', target: '/en/?utm_source=test' },
    { name: 'path without locale, English browser', path: '/calendar/', language: 'en-US', target: '/en/calendar/' },
    { name: 'path without locale, Hungarian browser', path: '/calendar/', language: 'hu-HU', target: '/hu/calendar/' },
  ];

  test('go to the language of the visitor', async ({ baseURL }) => {
    for (const { name, path, language, cookie, target } of cases) {
      // fetch of Node sends "Accept-Language: *" if the test does not set it
      const response = await fetch(`${baseURL}${path}`, {
        redirect: 'manual',
        headers: { 'Accept-Language': language ?? '', ...(cookie ? { Cookie: `nf_lang=${cookie}` } : {}) },
      });
      expect.soft(response.status, name).toBe(302);
      expect.soft(response.headers.get('location'), name).toBe(target);
    }
  });

  test('language switch saves the language for the root URL', async ({ page }) => {
    // The test browser is English
    await page.goto('/');
    await expect(page).toHaveURL(/\/en\/$/);
    await page.locator('header').getByRole('button', { name: 'HU', exact: true }).click();
    await expect(page).toHaveURL(/\/hu\/$/);
    await page.goto('/');
    await expect(page).toHaveURL(/\/hu\/$/);
  });
});

test('404 page is in the language of the path', async ({ page }) => {
  for (const locale of LOCALES) {
    const other = LOCALES.find((value) => value !== locale)!;
    const response = await page.goto(`/${locale}/no/such/page/`);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole('heading', { name: siteSettings(locale).not_found_title })).toBeVisible();
    await expect(page.getByText(siteSettings(other).not_found_title)).toBeHidden();
    await page.getByRole('link', { name: siteSettings(locale).not_found_link }).click();
    await expect(page).toHaveURL(new RegExp(`/${locale}/$`));
  }
});
