import { expect, test, type Page } from '@playwright/test';

interface PrintCall {
    title: string;
    images: number;
    loadedImages: number;
}

declare global {
    interface Window {
        printCalls: PrintCall[];
    }
}

const SCENARIOS = [
    {
        url: '/scenarios/mkg-copilot-overview-workshop',
        parts: ['module-1', 'lab-1', 'lab-2', 'lab-3', 'lab-4', 'lab-5', 'lab-6', 'lab-7', 'lab-8', 'wrap'],
    },
    {
        url: '/scenarios/m365-copilot-hands-on-lab',
        parts: ['module-0', 'module-1', 'module-2', 'lab-1', 'lab-2', 'lab-3', 'lab-4', 'lab-5', 'wrap'],
    },
];

// Replace the browser's print dialog with a record of what the page looked like when it opened
async function stubPrint(page: Page): Promise<void> {
    await page.addInitScript(() => {
        window.printCalls = [];
        window.print = () => {
            const images = Array.from(document.querySelectorAll<HTMLImageElement>('#module-content img'));
            window.printCalls.push({
                title: document.title,
                images: images.length,
                loadedImages: images.filter(img => img.complete && img.naturalWidth > 0).length,
            });
        };
    });
}

for (const { url, parts } of SCENARIOS) {
    test.describe(url, () => {
        test('every part prints under its own name with all images loaded', async ({ page }) => {
            test.setTimeout(90_000);
            await stubPrint(page);
            await page.goto(url);
            const pageTitle = await page.title();

            for (const [index, key] of parts.entries()) {
                await page.evaluate(hash => { window.location.hash = hash; }, key);
                await expect(page.locator('#module-nav a.active')).toHaveCount(1);
                const heading = (await page.locator(`#md-${key} h1`).textContent())?.trim();
                await expect(page.locator('#module-content h1')).toHaveText(heading ?? '');

                const button = page.locator('.print-btn');
                await expect(button).toHaveCount(1);
                await expect(button).toHaveText('In / Lưu PDF');
                expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(44);
                await button.click();

                await expect.poll(() => page.evaluate(() => window.printCalls.length)).toBe(index + 1);
                const call = await page.evaluate(() => window.printCalls[window.printCalls.length - 1]);
                expect(call.title).toBe(heading);
                expect(call.loadedImages, `images at ${key}`).toBe(call.images);

                await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
                expect(await page.title()).toBe(pageTitle);
                await expect(button).toBeEnabled();
                await expect(button).toHaveText('In / Lưu PDF');
            }
        });

        test('the printed page holds only the open lab', async ({ page }) => {
            await page.goto(`${url}#lab-1`);
            await expect(page.locator('.prompt-card').first()).toBeVisible();
            // Printable width of A4 with 15mm margins
            await page.setViewportSize({ width: 680, height: 1009 });
            await page.emulateMedia({ media: 'print' });

            await expect(page.locator('#module-content h1')).toBeVisible();
            await expect(page.locator('.prompt-card').first()).toBeVisible();
            for (const selector of ['.site-header', '.breadcrumb', '.module-sidebar', '.site-footer', '.print-btn', '#home-view', '#module-sources']) {
                await expect(page.locator(selector), selector).toBeHidden();
            }
            await expect(page.locator('.copy-btn').first()).toBeHidden();
            await expect(page.locator('#module-content table').first()).toHaveCSS('display', 'table');
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
            expect(overflow).toBe(0);
        });
    });
}

test('a broken image does not block printing', async ({ page }) => {
    await stubPrint(page);
    await page.route('**/cp-w1-07-glossary.webp', route => route.abort());
    await page.goto('/scenarios/mkg-copilot-overview-workshop#lab-1');
    await page.locator('.print-btn').click();
    await expect.poll(() => page.evaluate(() => window.printCalls.length)).toBe(1);
    const [call] = await page.evaluate(() => window.printCalls);
    expect(call.loadedImages).toBe(call.images - 1);
});

test('opening another lab while images load cancels the print', async ({ page }) => {
    await stubPrint(page);
    let release = (): void => {};
    const held = new Promise<void>(resolve => { release = resolve; });
    await page.route('**/cp-w1-07-glossary.webp', async route => {
        await held;
        await route.continue();
    });
    await page.goto('/scenarios/mkg-copilot-overview-workshop#lab-1');
    await page.locator('.print-btn').click();
    await expect(page.locator('.print-btn')).toHaveText('Đang chuẩn bị...');
    await expect(page.locator('.print-btn')).toBeDisabled();

    await page.locator('#module-nav a', { hasText: 'Lab 2' }).click();
    await expect(page.locator('#module-content h1')).toContainText('Lab 2');
    const loaded = page.waitForResponse('**/cp-w1-07-glossary.webp');
    release();
    await loaded;
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.printCalls.length)).toBe(0);
});
