import { expect, test } from '@playwright/test';

// Proves the built site is served and rendered in a real browser
test('library page loads', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('Thư viện Copilot');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Thư viện kịch bản Copilot');
});
