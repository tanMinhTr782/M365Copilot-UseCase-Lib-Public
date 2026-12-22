import path from 'node:path';
import { pathToFileURL } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const LAB_URL = '/scenarios/cskh-email-router-workflow';
const LAB_FILE = pathToFileURL(path.resolve('public/scenarios/cskh-email-router-workflow.html')).href;
const TEST_SECTION = 'buoc-10-kiem-tra-ket-qua';

const PARTS = [
    { key: 'module-1', title: 'Tổng quan và chuẩn bị', images: 1 },
    { key: 'lab-1', title: 'Phần 1 - Tạo workflow và trigger', images: 9 },
    { key: 'lab-2', title: 'Phần 2 - Phân loại email', images: 6 },
    { key: 'lab-3', title: 'Phần 3 - Nhánh Tra soát giao dịch', images: 24 },
    { key: 'lab-4', title: 'Phần 4 - Nhánh Xác nhận số dư', images: 10 },
    { key: 'lab-5', title: 'Phần 5 - Publish và kiểm tra', images: 6 },
    { key: 'wrap', title: 'Lưu ý khi áp dụng thực tế', images: 0 },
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

test('copy cards keep every line of the text', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(`${LAB_URL}#lab-2`);

    const copy = page.getByRole('button', { name: 'Sao chép Input to classify' });
    await copy.click();
    await expect(copy).toContainText('Đã sao chép!');
    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard.replace(/\r/g, '')).toBe('Phân loại email dựa trên:\nNgười gửi: [From]\nTiêu đề: [Subject]\nNội dung: [Body]');
});

test('test emails have separate copy buttons for subject and body', async ({ page }) => {
    await page.goto(`${LAB_URL}#lab-5`);
    await expect(page.getByRole('button', { name: 'Sao chép Nội dung email' })).toHaveCount(2);
    const subjects = page.getByRole('button', { name: 'Sao chép Tiêu đề email' });
    await expect(subjects).toHaveCount(2);
    await expect(subjects.first()).toHaveAttribute('data-copy', '[CSKH] Giao dịch chuyển tiền chưa đến tài khoản nhận');
    await expect(subjects.last()).toHaveAttribute('data-copy', '[CSKH] Đề nghị cấp thư xác nhận số dư');
});

test('tips and notes render without their markers', async ({ page }) => {
    await page.goto(`${LAB_URL}#lab-3`);
    await expect(page.locator('#module-content blockquote.tip').first()).toBeVisible();
    await page.goto(`${LAB_URL}#lab-5`);
    await expect(page.locator('#module-content blockquote.note').first()).toBeVisible();
    await expect(page.locator('#module-content')).not.toContainText(/\[!(TIP|NOTE)\]/);
});

test('every screenshot loads and has a caption', async ({ page }) => {
    for (const part of PARTS) {
        await page.goto('about:blank');
        await page.goto(`${LAB_URL}#${part.key}`);
        await expect(page.locator('#module-content h1')).toHaveText(part.title);
        await expect(page.locator('#module-content figure img')).toHaveCount(part.images);
        await expect(page.locator('#module-content figcaption')).toHaveCount(part.images);
        const broken = await page.locator('#module-content img').evaluateAll(images => Promise.all(
            (images as HTMLImageElement[]).map(image => {
                image.loading = 'eager';
                return image.decode().then(() => '', () => image.src);
            }),
        ));
        expect(broken.filter(Boolean)).toEqual([]);
    }
});

test('a screenshot opens full size and closes with Escape, keeping focus', async ({ page }) => {
    await page.goto(`${LAB_URL}#lab-1`);
    const zoom = page.locator('.zoom-btn').first();
    await zoom.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await expect(dialog.locator('img')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Đóng' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(zoom).toBeFocused();
});

test('a section link opens the part and scrolls to the heading', async ({ page }) => {
    await page.goto(`${LAB_URL}#module-1`);
    await page.locator(`#module-content a[href="#lab-5/${TEST_SECTION}"]`).click();
    await expect(page.locator('#module-nav a.active')).toHaveText('Phần 5 - Publish và kiểm tra');
    await expect(page.locator(`#${TEST_SECTION}`)).toBeInViewport();
});

test('the agenda names the steps in each part title', async ({ page }) => {
    await page.goto(LAB_URL);
    await expect(page.locator('.agenda-header span')).toHaveText(['Phần', 'Nội dung chính']);
    await expect(page.locator('.agenda-row .module-name')).toHaveText([
        'Tổng quan và chuẩn bị',
        'Phần 1 - Tạo workflow và trigger (Bước 1 - 2)',
        'Phần 2 - Phân loại email (Bước 3)',
        'Phần 3 - Nhánh Tra soát giao dịch (Bước 4 - 7)',
        'Phần 4 - Nhánh Xác nhận số dư (Bước 8)',
        'Phần 5 - Publish và kiểm tra (Bước 9 - 10)',
        'Lưu ý khi áp dụng thực tế',
    ]);
});

test('hash navigation opens a part and going back shows the agenda', async ({ page }) => {
    await page.goto(LAB_URL);
    await page.goto(`${LAB_URL}#lab-3`);
    await expect(page.locator('#module-nav a.active')).toHaveText('Phần 3 - Nhánh Tra soát giao dịch');

    await page.evaluate(() => { window.location.hash = 'wrap'; });
    await expect(page.locator('#module-nav a.active')).toHaveText('Lưu ý khi áp dụng thực tế');

    await page.evaluate(() => { window.location.hash = ''; });
    await expect(page.locator('#home-view')).toBeVisible();
});

test('breadcrumb shows on both views and leads back to the library', async ({ page }) => {
    await page.goto(LAB_URL);
    const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(breadcrumb).toContainText('Thư viện');
    await expect(breadcrumb).toContainText('CSKH Email Router - Workflow trên Microsoft Copilot harness');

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
    await expect(page.locator('#module-nav a.active')).toHaveText('Phần 2 - Phân loại email');
    await expect(page.locator('.prompt-card').first()).toBeVisible();
    expect(errors).toEqual([]);
});
