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

  test('phone menu opens the topic of the current page and closes after navigation', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(lastItem.href);

    // The subpage row scrolls to the current page
    const current = page.getByTestId('subpage-nav').getByText(lastItem.title, { exact: true });
    await expect(current).toBeInViewport({ ratio: 1 });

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

  test('footer shows the note from the content files', async ({ page }) => {
    await page.goto('/hu/');
    await expect(page.locator('footer')).toContainText(siteSettings('hu').footer_note);
  });
});
