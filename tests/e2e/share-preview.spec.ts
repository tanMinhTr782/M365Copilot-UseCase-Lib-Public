import { expect, test } from '@playwright/test';

const SITE = 'https://onelabdwp.info.vn';
const PAGES = ['/', '/scenarios/m365-copilot-hands-on-lab', '/scenarios/mkg-copilot-overview-workshop', '/scenarios/cskh-email-router-workflow'];

// Content of <meta property="..."> or <meta name="...">
function meta(page: import('@playwright/test').Page, attribute: 'property' | 'name', key: string) {
    return page.locator(`meta[${attribute}="${key}"]`).getAttribute('content');
}

for (const path of PAGES) {
    test(`${path} has a link preview matching the page`, async ({ page }) => {
        await page.goto(path);
        expect(await meta(page, 'property', 'og:title')).toBe(await page.title());
        expect(await meta(page, 'property', 'og:description')).toBe(await meta(page, 'name', 'description'));
        expect(await meta(page, 'property', 'og:url')).toBe(`${SITE}${path}`);
        expect(await meta(page, 'property', 'og:image')).toBe(`${SITE}/og-image.jpg`);
        expect(await meta(page, 'name', 'twitter:card')).toBe('summary_large_image');
    });
}

test('the preview image is served', async ({ request }) => {
    const response = await request.get('/og-image.jpg');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('image/jpeg');
});

// Headers come from public/_headers, which only Cloudflare reads, so this runs only against a deployed site
test('built JS is cached for a year on the deployed site', async ({ page, request }) => {
    test.skip(!process.env.BASE_URL, 'needs BASE_URL (astro preview ignores _headers)');
    await page.goto('/');
    const script = await page.locator('script[type="module"][src^="/_astro/"]').first().getAttribute('src');
    const response = await request.get(script!);
    expect(response.headers()['cache-control']).toBe('public, max-age=31536000, immutable');
    expect(response.headers()['x-content-type-options']).toBe('nosniff');
});
