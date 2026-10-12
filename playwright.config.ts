import { defineConfig, devices } from '@playwright/test';

// Preview runs on its own port so it never collides with `astro dev` (4321)
const PORT = 4322;
const isCI = Boolean(process.env.CI);
// BASE_URL runs the suite against a deployed site instead of a local preview
const baseURL = process.env.BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
    testDir: 'tests/e2e',
    fullyParallel: true,
    forbidOnly: isCI,
    retries: isCI ? 1 : 0,
    reporter: isCI ? 'github' : 'list',
    use: {
        baseURL,
        trace: 'on-first-retry',
    },
    projects: [
        { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    ],
    webServer: process.env.BASE_URL ? undefined : {
        command: `npm run build && npx astro preview --port ${PORT}`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !isCI,
        timeout: 180_000,
    },
});
