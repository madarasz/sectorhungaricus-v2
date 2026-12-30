import { test, expect, Page } from './fixtures';
import { NAME_LINK_STORE, STORES, storeLinkUrl } from '@/lib/storeBoxes';
import { Locale, markdownHeadings, readCollection, siteSettings, subpageData, subpageStoreBoxes } from './helpers/content';

function textBlocks(data: Record<string, unknown>): Array<{ type: string; style: string; content: string }> {
  return ((data.content_blocks ?? []) as Array<{ type: string; style: string; content: string }>).filter(({ type }) => type === 'text_block');
}

test.describe('Subpages Navigation Tests', () => {
  // Pages excluded from content length check
  const EXCLUDED_TITLES = [
    subpageData('kill-team-killteam-gallery', 'hu').title,
    subpageData('kill-team-killteam-gallery', 'en').title,
  ];

  // Helper function to check content has at least 100 characters
  async function checkContentLength(page: Page) {
    const subpageContent = page.locator('[data-testid="subpage-content"]');
    await expect(subpageContent).toBeVisible();
    
    const textContent = await subpageContent.textContent();
    expect(textContent?.length || 0).toBeGreaterThanOrEqual(100);
  }

  // Helper function to navigate through all subpages
  async function navigateSubpages(page: Page, locale: string, gameSlug: string, subpageSlug: string) {
    // Navigate to the initial subpage
    await page.goto(`/${locale}/${gameSlug}/${subpageSlug}/`);
    
    // Check initial content
    await checkContentLength(page);
    
    // Find the subpage navigation
    const subpageNav = page.getByTestId('subpage-nav');
    await expect(subpageNav).toBeVisible();
    
    // Get all subpage links
    const subpageLinks = subpageNav.locator('a[href*="/' + gameSlug + '/"]');
    const linkCount = await subpageLinks.count();
    
    // Navigate through each subpage
    for (let i = 0; i < linkCount; i++) {
      // Get the link again (page might have changed)
      const currentLinks = subpageNav.locator('a[href*="/' + gameSlug + '/"]');
      const link = currentLinks.nth(i);
      
      // Get the href and title before clicking
      const href = await link.getAttribute('href');
      const title = await link.textContent();
      
      // Click the link
      await link.click();
      
      // Wait for URL to change
      await page.waitForURL(`**${href}`, { timeout: 5000 });
      
      // Verify we're on the correct page
      expect(page.url()).toContain(href);
      
      // Check content length
      if (!EXCLUDED_TITLES.includes(title!)) {
        await checkContentLength(page);
      }
      
      // Verify the link is marked as active
      await expect(link).toHaveAttribute('aria-current', 'page');
    }
    
    return linkCount;
  }

  // Both locales use the same navigation code, so one locale is enough
  test('English subpages navigation - Kill Team', async ({ page }) => {
    const linkCount = await navigateSubpages(page, 'en', 'kill-team', 'what-is-kill-team');

    // Verify we navigated through multiple subpages
    expect(linkCount).toBeGreaterThan(1);
  });

  test('Our Artists page loads correctly', async ({ page }) => {
    await page.goto('/hu/painting-hobby/our-artists/');

    const subpageContent = page.locator('[data-testid="subpage-content"]');
    await expect(subpageContent).toBeVisible();

    // The portfolio link shows the site name, the badge text comes from the CMS
    const link = page.getByTestId('artist-portfolio-link').first();
    await expect(link).toHaveText(new URL((await link.getAttribute('href'))!).hostname.replace(/^www\./, ''));
    await expect(page.getByTestId('artist-commission-badge').first()).toHaveText(siteSettings('hu').commission_label);

    // Verify there are multiple artist blocks
    const artistBlocks = page.locator('[data-testid="artist-block"]');
    const artistCount = await artistBlocks.count();
    expect(artistCount).toBeGreaterThan(1);

    // Verify each artist block has a gallery with images
    for (let i = 0; i < artistCount; i++) {
      const artistBlock = artistBlocks.nth(i);
      const gallery = artistBlock.locator('[data-testid="gallery-container"]');
      await expect(gallery).toBeVisible();

      // Verify gallery has at least one thumbnail
      const thumbnails = gallery.locator('[data-testid^="gallery-thumbnail-"]');
      const thumbnailCount = await thumbnails.count();
      expect(thumbnailCount).toBeGreaterThan(0);
    }
  });

  test('Subpage title is visible on mobile and desktop', async ({ page }) => {
    const title = page.locator('[data-testid="subpage-content"] h1');

    await page.goto('/hu/kill-team/choose-a-team/');
    for (const viewport of [{ width: 375, height: 812 }, { width: 1280, height: 720 }]) {
      await page.setViewportSize(viewport);
      await expect(title).toHaveText(subpageData('kill-team-choose-a-team', 'hu').title as string);
      expect((await title.boundingBox())?.height ?? 0).toBeGreaterThan(20);
    }
  });

  test('a text block with columns starts a column at each heading', async ({ page }) => {
    const subpage = readCollection('subpages', 'en').find(({ data }) => textBlocks(data).some(({ style }) => style === 'columns'))!;
    const block = textBlocks(subpage.data).find(({ style }) => style === 'columns')!;
    const headings = markdownHeadings(block.content, 3);
    expect(headings.length).toBeGreaterThan(1);

    await page.goto(`/en/${subpage.data.game}/${subpage.data.slug}/`);
    const columns = page.locator('[data-style="columns"]').first().getByTestId('text-column');
    await expect(columns.locator('h3')).toHaveText(headings);

    // Side by side on desktop, below each other on a phone
    const top = async (index: number) => (await columns.nth(index).boundingBox())!.y;
    expect(await top(1)).toBeCloseTo(await top(0), 0);
    await page.setViewportSize({ width: 375, height: 812 });
    expect(await top(1)).toBeGreaterThan(await top(0));
  });
});

test.describe('Store boxes in subpage text', () => {
  // store-links.spec.ts checks the en page
  for (const locale of ['hu'] as Locale[]) {
    test(`store box reference shows the store links (${locale})`, async ({ page }) => {
      const [ref] = subpageStoreBoxes(locale);
      test.skip(!ref, `No ${locale} subpage refers to a store box`);

      await page.goto(ref.url);
      const box = page.getByTestId('text-block').getByTestId('store-box').filter({ hasText: ref.box.name }).first();
      await expect(box).toBeVisible();
      // The reference text is replaced
      await expect(page.getByTestId('text-block').filter({ hasText: /\{[a-z0-9-]+\}/ })).toHaveCount(0);

      const nameUrl = ref.box[NAME_LINK_STORE.field];
      if (nameUrl) {
        await expect(box.getByTestId('store-box-name-link')).toHaveAttribute('href', storeLinkUrl(NAME_LINK_STORE, nameUrl));
      } else {
        await expect(box.getByTestId('store-box-name')).toHaveText(ref.box.name);
      }
      for (const store of STORES) {
        const link = box.getByTestId(`store-box-icon-${store.id}`);
        if (ref.box[store.field]) {
          await expect(link).toHaveAttribute('href', storeLinkUrl(store, ref.box[store.field]!));
          await expect(link).toHaveAttribute('target', '_blank');
        } else {
          await expect(link).toHaveCount(0);
        }
      }
    });
  }
});
