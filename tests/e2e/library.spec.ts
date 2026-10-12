import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const LAB_TITLE = 'Microsoft 365 Copilot - Hands-on Lab';
const ALL_APPS = ['Outlook', 'Teams', 'Word', 'PowerPoint', 'Excel', 'Copilot Chat', 'Agents'];

// Collect console errors and uncaught exceptions for the whole test
function trackErrors(page: Page): string[] {
    const errors: string[] = [];
    page.on('console', message => {
        if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', error => errors.push(error.message));
    return errors;
}

test.describe('library page', () => {
    test('shows the header, intro and a full scenario row', async ({ page }) => {
        const errors = trackErrors(page);
        await page.goto('/');
        await expect(page).toHaveTitle('Thư viện Copilot');
        await expect(page.getByRole('link', { name: 'Thư viện Copilot' })).toHaveAttribute('href', '/');
        await expect(page.locator('h1')).toHaveText('Thư viện kịch bản Copilot');
        await expect(page.getByText('Hướng dẫn từng bước để dùng Copilot trong công việc hằng ngày.').first()).toBeVisible();

        const row = page.getByRole('link', { name: new RegExp(LAB_TITLE) });
        await expect(row).toHaveAttribute('href', '/scenarios/m365-copilot-hands-on-lab.html');
        await expect(row.locator('h2')).toHaveText(LAB_TITLE);
        await expect(row).toContainText('Khám phá và áp dụng Copilot vào công việc hằng ngày trên Outlook, Teams, Office và AI Agent.');
        await expect(row.locator('.scenario-info')).toHaveText(`2 giờ 40 phút · 19 bài tập · ${ALL_APPS.join(', ')}`);
        await expect(page.locator('[data-result-count]')).toHaveText('1 kịch bản');
        expect(errors).toEqual([]);
    });

    test('has no add-scenario button or contribution link', async ({ page }) => {
        await page.goto('/');
        await expect(page.getByText(/Thêm kịch bản|Hướng dẫn đóng góp/)).toHaveCount(0);
    });

    test('opens the scenario from its row', async ({ page }) => {
        await page.goto('/');
        await page.getByRole('link', { name: new RegExp(LAB_TITLE) }).click();
        await expect(page).toHaveURL(/\/scenarios\/m365-copilot-hands-on-lab\.html$/);
        await expect(page.locator('#home-view')).toBeVisible();
    });

    test('has no horizontal scroll at 375px and 44px tap targets', async ({ page }) => {
        await page.setViewportSize({ width: 375, height: 800 });
        await page.goto('/');
        await page.evaluate(() => document.fonts.ready);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

        const targets = page.locator('a, button, input');
        for (let index = 0; index < await targets.count(); index++) {
            const target = targets.nth(index);
            const box = await target.boundingBox();
            expect(box?.height, await target.evaluate(element => element.outerHTML.slice(0, 80))).toBeGreaterThanOrEqual(44);
        }
    });

    test('passes axe checks, including the empty state', async ({ page }) => {
        await page.goto('/');
        expect((await new AxeBuilder({ page }).analyze()).violations.map(violation => violation.id)).toEqual([]);
        await page.getByLabel('Tìm kịch bản').fill('xyz');
        await expect(page.getByText('Không tìm thấy kịch bản phù hợp')).toBeVisible();
        expect((await new AxeBuilder({ page }).analyze()).violations.map(violation => violation.id)).toEqual([]);
    });
});

test.describe('search', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/');
    });

    for (const query of ['tom tat email', 'tóm tắt email', 'TOM TAT', 'outlook', 'bien ban cuoc hop']) {
        test(`finds the Hands-on Lab with "${query}"`, async ({ page }) => {
            await page.getByLabel('Tìm kịch bản').fill(query);
            await expect(page.getByRole('link', { name: new RegExp(LAB_TITLE) })).toBeVisible();
            await expect(page.locator('[data-result-count]')).toHaveText('1 kịch bản');
            await expect(page.locator('[data-empty-state]')).toBeHidden();
        });
    }

    test('shows the empty state and recovers when the query is cleared', async ({ page }) => {
        const errors = trackErrors(page);
        const search = page.getByLabel('Tìm kịch bản');
        await search.fill('xyz');
        await expect(page.locator('[data-result-count]')).toHaveText('0 kịch bản');
        await expect(page.locator('[data-empty-state]')).toContainText('Không tìm thấy kịch bản phù hợp');
        await expect(page.locator('[data-empty-state]')).toContainText('Thử từ khóa khác hoặc chọn "Tất cả".');
        await expect(page.getByRole('link', { name: new RegExp(LAB_TITLE) })).toBeHidden();

        await search.fill('');
        await expect(page.locator('[data-result-count]')).toHaveText('1 kịch bản');
        await expect(page.getByRole('link', { name: new RegExp(LAB_TITLE) })).toBeVisible();
        expect(errors).toEqual([]);
    });

    test('the result count is announced politely', async ({ page }) => {
        await expect(page.locator('[data-result-count]')).toHaveAttribute('aria-live', 'polite');
    });
});

test.describe('app filter', () => {
    test.beforeEach(async ({ page }) => {
        await page.goto('/');
    });

    test('has "Tất cả" plus one chip per app in use, in the fixed order', async ({ page }) => {
        const chips = page.getByRole('group', { name: 'Lọc theo ứng dụng' }).getByRole('button');
        await expect(chips).toHaveText(['Tất cả', ...ALL_APPS]);
        await expect(chips.first()).toHaveAttribute('aria-pressed', 'true');
    });

    test('selects one chip at a time and combines with search', async ({ page }) => {
        const filter = page.getByRole('group', { name: 'Lọc theo ứng dụng' });
        const lab = page.getByRole('link', { name: new RegExp(LAB_TITLE) });

        await filter.getByRole('button', { name: 'Outlook' }).click();
        await expect(filter.getByRole('button', { name: 'Outlook' })).toHaveAttribute('aria-pressed', 'true');
        await expect(filter.getByRole('button', { name: 'Tất cả' })).toHaveAttribute('aria-pressed', 'false');
        await expect(lab).toBeVisible();

        await page.getByLabel('Tìm kịch bản').fill('xyz');
        await expect(page.locator('[data-result-count]')).toHaveText('0 kịch bản');

        await page.getByLabel('Tìm kịch bản').fill('tom tat');
        await filter.getByRole('button', { name: 'Tất cả' }).click();
        await expect(filter.getByRole('button', { name: 'Outlook' })).toHaveAttribute('aria-pressed', 'false');
        await expect(lab).toBeVisible();
        await expect(page.locator('[data-result-count]')).toHaveText('1 kịch bản');
    });

    test('works from the keyboard with Enter and Space', async ({ page }) => {
        const filter = page.getByRole('group', { name: 'Lọc theo ứng dụng' });
        await page.getByLabel('Tìm kịch bản').focus();
        await page.keyboard.press('Tab');
        await expect(filter.getByRole('button', { name: 'Tất cả' })).toBeFocused();

        await page.keyboard.press('Tab');
        await expect(filter.getByRole('button', { name: 'Outlook' })).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(filter.getByRole('button', { name: 'Outlook' })).toHaveAttribute('aria-pressed', 'true');

        await page.keyboard.press('Tab');
        await page.keyboard.press('Space');
        await expect(filter.getByRole('button', { name: 'Teams' })).toHaveAttribute('aria-pressed', 'true');
        await expect(filter.getByRole('button', { name: 'Outlook' })).toHaveAttribute('aria-pressed', 'false');
    });
});

test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    test('still lists every scenario and hides search and filter', async ({ page }) => {
        await page.goto('/');
        await expect(page.getByRole('link', { name: new RegExp(LAB_TITLE) })).toBeVisible();
        await expect(page.locator('.scenario-info')).toHaveText(`2 giờ 40 phút · 19 bài tập · ${ALL_APPS.join(', ')}`);
        await expect(page.getByLabel('Tìm kịch bản')).toBeHidden();
        await expect(page.getByRole('group', { name: 'Lọc theo ứng dụng' })).toBeHidden();
        await expect(page.locator('[data-empty-state]')).toBeHidden();
    });
});
