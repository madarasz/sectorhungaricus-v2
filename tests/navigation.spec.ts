import { test, expect } from './fixtures';
import { menuTopics, pageData, siteSettings } from './helpers/content';

const TOPICS = menuTopics('en');
const [topic] = TOPICS;
const lastItem = topic.items[topic.items.length - 1];

test.describe('Navigation Tests', () => {
  test('desktop menu shows all topics, and a topic opens a list of its subpages', async ({ page }) => {
    await page.goto('/en/');
    const nav = page.getByTestId('main-nav');

    for (const { title } of TOPICS) {
      await expect(nav.getByRole('button', { name: title, exact: true })).toBeVisible();
    }

    const button = nav.getByRole('button', { name: topic.title, exact: true });
    const links = nav.locator(`#nav-topic-${topic.slug} a`);
    await expect(links.first()).toBeHidden();
    await button.click();
    await expect(links).toHaveText(topic.items.map(({ title }) => title));

    // Escape and a click outside the menu close the list
    await page.keyboard.press('Escape');
    await expect(links.first()).toBeHidden();
    await button.click();
    await page.mouse.click(5, 500);
    await expect(links.first()).toBeHidden();

    await button.click();
    await links.last().click();
    await page.waitForURL(`**${lastItem.href}`);
    await expect(links.first()).toBeHidden();
    await expect(button).toHaveAttribute('aria-current', 'true');
  });

  test('menu closes after a click on a link to the current page', async ({ page }) => {
    await page.goto(lastItem.href);
    const nav = page.getByTestId('main-nav');
    const links = nav.locator(`#nav-topic-${topic.slug} a`);
    await nav.getByRole('button', { name: topic.title, exact: true }).click();
    await links.last().click();
    await expect(links.first()).toBeHidden();

    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/en/');
    await page.getByTestId('mobile-menu-button').click();
    await expect(page.getByTestId('mobile-menu')).toBeVisible();
    await page.locator('header a[href="/en/"]').click();
    await expect(page.getByTestId('mobile-menu')).toBeHidden();
  });

  test('phone menu opens the topic of the current page and closes after navigation', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(lastItem.href);

    // The menu button is the only menu on a phone
    await expect(page.getByTestId('subpage-nav')).toBeHidden();

    const menuButton = page.getByTestId('mobile-menu-button');
    const menu = page.getByTestId('mobile-menu');
    await expect(menuButton).toHaveAccessibleName(siteSettings('en').menu_label);
    await expect(menu).toBeHidden();
    await menuButton.click();
    await expect(menu.getByText(pageData('support-us', 'en').title)).toBeVisible();
    await expect(menu.locator(`#mobile-topic-${topic.slug} a`)).toHaveText(topic.items.map(({ title }) => title));
    await expect(menu.getByText(lastItem.title, { exact: true })).toHaveAttribute('aria-current', 'page');

    // One topic is open at a time
    const other = TOPICS[1];
    await menu.getByRole('button', { name: other.title, exact: true }).click();
    await expect(menu.locator(`#mobile-topic-${topic.slug}`)).toBeHidden();
    await menu.getByText(other.items[0].title, { exact: true }).click();
    await page.waitForURL(`**${other.items[0].href}`);
    await expect(menu).toBeHidden();
  });

  test('a subpage links to the next subpage of the topic, the last one has no link', async ({ page }) => {
    await page.goto(topic.items[0].href);
    const next = page.getByTestId('next-subpage');
    await expect(next).toHaveText(topic.items[1].title);
    await expect(next).toHaveAttribute('href', topic.items[1].href);

    await page.goto(lastItem.href);
    await expect(page.getByTestId('subpage-content')).toBeVisible();
    await expect(next).toHaveCount(0);
  });

  test('footer shows the note and a list of all subpages for each topic, a phone only the note', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/hu/');
    await expect(page.locator('footer')).toContainText(siteSettings('hu').footer_note);
    for (const { title, items } of menuTopics('hu', { includeHidden: true })) {
      const links = page.locator('footer').getByRole('navigation', { name: title, exact: true }).getByRole('link');
      await expect(links).toHaveText(items.map((item) => item.title));
      expect(await links.evaluateAll((all) => all.map((link) => link.getAttribute('href')))).toEqual(items.map(({ href }) => href));
    }
    await page.setViewportSize({ width: 360, height: 740 });
    await expect(page.locator('footer')).toContainText(siteSettings('hu').footer_note);
    for (const column of await page.getByTestId('footer-column').all()) await expect(column).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test('the support popup of the footer is fully on the screen', async ({ page }) => {
    await page.route('https://ko-fi.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '' }));
    await page.goto('/hu/');
    const button = page.locator('footer').getByRole('button', { name: pageData('support-us', 'hu').title });
    for (const width of [768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await button.click();
      await expect(page.locator('footer iframe')).toBeInViewport({ ratio: 0.99 });
      await page.mouse.click(3, 3);
      await expect(page.locator('footer iframe')).toHaveCount(0);
    }
  });
});
