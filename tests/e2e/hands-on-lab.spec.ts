import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test, type Page } from '@playwright/test';

const LAB_URL = '/scenarios/m365-copilot-hands-on-lab.html';
const LAB_FILE = pathToFileURL(path.resolve('public/scenarios/m365-copilot-hands-on-lab.html')).href;

const PARTS = [
    { key: 'module-0', title: 'Module 1 - Chào mừng và kiểm tra licence' },
    { key: 'module-1', title: 'Module 2 - Copilot là gì' },
    { key: 'module-2', title: 'Module 3 - Nền tảng viết prompt' },
    { key: 'lab-1', title: 'Lab 1 - Outlook và Teams' },
    { key: 'lab-2', title: 'Lab 2 - Word và PowerPoint' },
    { key: 'lab-3', title: 'Lab 3 - Excel và ứng dụng Copilot' },
    { key: 'lab-4', title: 'Lab 4 - Agent dựng sẵn của Microsoft' },
    { key: 'lab-5', title: 'Lab 5 - AI Agent với Agent Builder' },
    { key: 'wrap', title: 'Tổng kết và bài tập về nhà' },
];

// Collect console errors and uncaught exceptions for the whole test
function trackErrors(page: Page): string[] {
    const errors: string[] = [];
    page.on('console', message => {
        if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', error => errors.push(error.message));
    return errors;
}

test('every part opens from the agenda and from the sidebar', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto(LAB_URL);
    await expect(page.locator('#home-view')).toBeVisible();

    for (const part of PARTS) {
        await page.locator('#home-view .agenda-row a', { hasText: part.title }).click();
        await expect(page.locator('#module-view')).toBeVisible();
        await expect(page.locator('#module-content h1')).toBeVisible();
        await expect(page.locator('#module-nav a.active')).toHaveText(part.title);
        await expect(page.locator('#module-nav a')).toHaveCount(PARTS.length);

        await page.locator('.back-link').click();
        await expect(page.locator('#home-view')).toBeVisible();
    }

    // Sidebar navigation between parts without going home
    await page.locator('#home-view .agenda-row a').first().click();
    for (const part of PARTS) {
        await page.locator('#module-nav a', { hasText: part.title }).click();
        await expect(page.locator('#module-nav a.active')).toHaveText(part.title);
    }
    expect(errors).toEqual([]);
});

test('prompt cards copy their text', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`${LAB_URL}#lab-1`);

    const card = page.locator('.prompt-card').first();
    await expect(card).toBeVisible();
    const copy = card.getByRole('button', { name: 'Sao chép prompt' });
    await copy.click();
    await expect(copy).toContainText('Đã sao chép!');
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toBe(await copy.getAttribute('data-copy'));
    expect(clipboard.length).toBeGreaterThan(0);
});

test('tip, note and download blocks render', async ({ page }) => {
    await page.goto(`${LAB_URL}#module-0`);
    await expect(page.locator('.download-block')).toBeVisible();
    await expect(page.locator('.download-item')).toHaveCount(3);
    await expect(page.locator('#module-content blockquote.tip, #module-content blockquote.note').first()).toBeVisible();
    await expect(page.locator('#module-content')).not.toContainText('[!TIP]');
    await expect(page.locator('#module-content')).not.toContainText('[!NOTE]');
});

test('hash navigation opens a part and going back shows the agenda', async ({ page }) => {
    await page.goto(LAB_URL);
    await page.goto(`${LAB_URL}#lab-3`);
    await expect(page.locator('#module-nav a.active')).toHaveText('Lab 3 - Excel và ứng dụng Copilot');

    await page.evaluate(() => { window.location.hash = 'wrap'; });
    await expect(page.locator('#module-nav a.active')).toHaveText('Tổng kết và bài tập về nhà');

    await page.evaluate(() => { window.location.hash = ''; });
    await expect(page.locator('#home-view')).toBeVisible();
});

test('works when opened straight from disk', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto(`${LAB_FILE}#lab-2`);
    await expect(page.locator('#module-nav a.active')).toHaveText('Lab 2 - Word và PowerPoint');
    await expect(page.locator('.prompt-card').first()).toBeVisible();
    expect(errors).toEqual([]);
});
