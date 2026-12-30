import { test as base } from '@playwright/test';
import { bcpFixture, mockBcp } from './helpers/bcp';
import { mockGoogleCalendar, mockMetagames } from './helpers/calendar';

export { expect } from '@playwright/test';
export type { Locator, Page } from '@playwright/test';

// Team photos come from the warhammer.com shop; slow responses from it make page loads slow or time out.
// The BCP API (live tournament results) Google Calendar and Metagames get fixed answers.
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route(/^https:\/\/www\.warhammer\.com\//, (route) => route.abort());
    await mockBcp(page, bcpFixture());
    await mockGoogleCalendar(page, []);
    await mockMetagames(page, []);
    await use(page);
  },
});
