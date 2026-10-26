import { expect, test } from '@playwright/test';

const LINKS: [string, string][] = [
    ['/copilot-overview', '/scenarios/mkg-copilot-overview-workshop'],
    ['/copilot-basic', '/scenarios/m365-copilot-hands-on-lab'],
];

// Short links live in cloudflare/worker.js, which astro preview does not run.
// A real browser matters here: curl got the redirect while browsers got the 404 page.
for (const [link, target] of LINKS) {
    test(`${link} opens ${target} in a browser`, async ({ page }) => {
        test.skip(!process.env.BASE_URL, 'needs BASE_URL (astro preview has no Worker)');
        await page.goto(`${link}#lab-2`);
        await expect(page).toHaveURL(new RegExp(`${target}#lab-2$`));
        await expect(page.locator('#module-nav')).toBeAttached();
    });
}
