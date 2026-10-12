import path from 'node:path';
import { pathToFileURL } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const LAB_URL = '/scenarios/mkg-copilot-overview-workshop.html';
const LAB_FILE = pathToFileURL(path.resolve('public/scenarios/mkg-copilot-overview-workshop.html')).href;
const DOWNLOAD_SECTION = 'cach-tai-file-word-excel-ve-may';

const PARTS = [
    { key: 'module-1', title: 'Giới thiệu và chuẩn bị' },
    { key: 'lab-1', title: 'Lab 1 - Copilot trong Word' },
    { key: 'lab-2', title: 'Lab 2 - Copilot trong Excel' },
    { key: 'lab-3', title: 'Lab 3 - Copilot trong PowerPoint' },
    { key: 'lab-4', title: 'Lab 4 - Copilot trong Outlook' },
    { key: 'lab-5', title: 'Lab 5 - Copilot trong Teams' },
    { key: 'lab-6', title: 'Lab 6 - Researcher Agent' },
    { key: 'lab-7', title: 'Lab 7 - Analyst Agent' },
    { key: 'lab-8', title: 'Lab 8 - Agent Builder in Copilot Chat' },
    { key: 'wrap', title: 'Tổng kết' },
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

test('"Bắt đầu lab" opens the first part', async ({ page }) => {
    await page.goto(LAB_URL);
    await page.getByRole('link', { name: 'Bắt đầu lab →' }).click();
    await expect(page.locator('#module-nav a.active')).toHaveText(PARTS[0].title);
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

test('demo files, tip and the embedded image render', async ({ page }) => {
    await page.goto(`${LAB_URL}#module-1`);
    await expect(page.locator('.download-block')).toBeVisible();
    await expect(page.locator('.download-item')).toHaveCount(7);
    for (const item of await page.locator('.download-item').all()) {
        await expect(item).toHaveAttribute('href', /^https:\/\/onelabvietnam-my\.sharepoint\.com\//);
        await expect(item).toHaveAttribute('target', '_blank');
    }
    await expect(page.locator('.folder-btn')).toHaveAttribute('href', /^https:\/\/onelabvietnam-my\.sharepoint\.com\//);
    await expect(page.locator('#module-content blockquote.tip').first()).toBeVisible();
    await expect(page.locator('#module-content')).not.toContainText('[!TIP]');

    const image = page.locator('#module-content img.content-img');
    await expect(image).toHaveAttribute('src', /^data:image\/png;base64,/);
    await image.scrollIntoViewIfNeeded();
    expect(await image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

test('file links in a lab point at SharePoint', async ({ page }) => {
    await page.goto(`${LAB_URL}#lab-1`);
    const link = page.locator('#module-content a.file-link').first();
    await expect(link).toHaveAttribute('href', /^https:\/\/onelabvietnam-my\.sharepoint\.com\//);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(page.locator('#module-content a[href^="#file-"]')).toHaveCount(0);
});

test('a section link opens the part and scrolls to the heading', async ({ page }) => {
    await page.goto(`${LAB_URL}#lab-1`);
    await page.locator(`#module-content a[href="#module-1/${DOWNLOAD_SECTION}"]`).first().click();
    await expect(page.locator('#module-nav a.active')).toHaveText(PARTS[0].title);
    await expect(page.locator(`#${DOWNLOAD_SECTION}`)).toBeInViewport();
});

test('hash navigation opens a part and going back shows the agenda', async ({ page }) => {
    await page.goto(LAB_URL);
    await page.goto(`${LAB_URL}#lab-3`);
    await expect(page.locator('#module-nav a.active')).toHaveText('Lab 3 - Copilot trong PowerPoint');

    await page.evaluate(() => { window.location.hash = 'wrap'; });
    await expect(page.locator('#module-nav a.active')).toHaveText('Tổng kết');

    await page.evaluate(() => { window.location.hash = ''; });
    await expect(page.locator('#home-view')).toBeVisible();
});

test('breadcrumb shows on both views and leads back to the library', async ({ page }) => {
    await page.goto(LAB_URL);
    const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(breadcrumb).toContainText('Thư viện');
    await expect(breadcrumb).toContainText('Copilot Overview Workshop - Minh Khang Group');

    await page.locator('#home-view .agenda-row a').first().click();
    await expect(page.locator('#module-view')).toBeVisible();
    const home = breadcrumb.getByRole('link', { name: 'Thư viện' });
    await expect(home).toBeVisible();
    const box = await home.boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(44);

    await home.click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator('h1')).toHaveText('Thư viện kịch bản Copilot');
});

test('uses Be Vietnam Pro and never loads Inter', async ({ page }) => {
    const fontRequests: string[] = [];
    page.on('request', request => {
        if (request.url().includes('fonts.g')) fontRequests.push(request.url());
    });
    await page.goto(LAB_URL);
    await page.evaluate(() => document.fonts.ready);

    expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toMatch(/^"?Be Vietnam Pro"?,/);
    expect(await page.evaluate(() => document.fonts.check('16px "Be Vietnam Pro"', 'Tiếng Việt'))).toBe(true);
    expect(fontRequests.some(url => url.includes('Be+Vietnam+Pro'))).toBe(true);
    expect(fontRequests.filter(url => /Inter/.test(url))).toEqual([]);
});

test('has no horizontal scroll at 375px', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    for (const hash of ['', ...PARTS.map(part => `#${part.key}`)]) {
        await page.goto('about:blank');
        await page.goto(`${LAB_URL}${hash}`);
        await page.evaluate(() => document.fonts.ready);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `overflow at ${hash || 'agenda'}`).toBe(0);
    }
});

test('passes axe checks on the agenda and every part', async ({ page }) => {
    test.setTimeout(90_000);
    for (const hash of ['', ...PARTS.map(part => `#${part.key}`)]) {
        await page.goto('about:blank');
        await page.goto(`${LAB_URL}${hash}`);
        await page.evaluate(() => document.fonts.ready);
        const results = await new AxeBuilder({ page }).analyze();
        const summary = results.violations.map(violation => `${violation.id} (${violation.nodes.length})`);
        expect(summary, `axe at ${hash || 'agenda'}`).toEqual([]);
    }
});

test('needs no script from another site', async ({ page }) => {
    const errors = trackErrors(page);
    // Content is HTML already in the page, so blocking every script download changes nothing
    await page.route('**/*', route => (route.request().resourceType() === 'script' ? route.abort() : route.continue()));
    await page.goto(`${LAB_URL}#lab-2`);
    await expect(page.locator('script[src]')).toHaveCount(0);
    await expect(page.locator('.prompt-card').first()).toBeVisible();
    expect(errors).toEqual([]);
});

test.describe('with JavaScript off', () => {
    test.use({ javaScriptEnabled: false });

    test('every part can still be read', async ({ page }) => {
        await page.goto(LAB_URL);
        for (const { key } of PARTS) {
            await expect(page.locator(`#md-${key} h1`)).toBeVisible();
        }
    });
});

test('works when opened straight from disk', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto(`${LAB_FILE}#lab-2`);
    await expect(page.locator('#module-nav a.active')).toHaveText('Lab 2 - Copilot trong Excel');
    await expect(page.locator('.prompt-card').first()).toBeVisible();
    expect(errors).toEqual([]);
});
