import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const MISSING = ['/khong-co-trang-nay', '/scenarios/khong-co-kich-ban-nay'];

for (const path of MISSING) {
    test(`${path} answers 404 with the not-found page`, async ({ page }) => {
        const response = await page.goto(path);
        expect(response?.status()).toBe(404);
        await expect(page).toHaveTitle('Không tìm thấy trang - Thư viện Copilot');
        await expect(page.locator('h1')).toHaveText('Không tìm thấy trang');
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
    });
}

test('the not-found page leads back to the library and lists every scenario', async ({ page }) => {
    await page.goto(MISSING[0]);
    await expect(page.locator('[data-scenario-row] h2')).toHaveText([
        'Copilot Overview Workshop - Minh Khang Group',
        'CSKH Email Router - Workflow trên Microsoft Copilot harness',
        'Microsoft 365 Copilot - Hands-on Lab',
    ]);
    await page.getByRole('link', { name: 'Về thư viện' }).click();
    await expect(page.locator('h1')).toHaveText('Thư viện kịch bản Copilot');
});

test('the not-found page fits 375px, has 44px tap targets and passes axe', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto(MISSING[0]);
    await page.evaluate(() => document.fonts.ready);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    const links = page.locator('a');
    for (let index = 0; index < await links.count(); index++) {
        expect((await links.nth(index).boundingBox())?.height).toBeGreaterThanOrEqual(44);
    }
    expect((await new AxeBuilder({ page }).analyze()).violations.map(violation => violation.id)).toEqual([]);
});
