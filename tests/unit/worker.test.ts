import { describe, expect, it } from 'vitest';
import worker from '../../cloudflare/worker.js';

const ORIGIN = 'https://onelabdwp.info.vn';

// Stand-in for the static assets binding: answers every request with 404 and remembers what it got
function fakeAssets() {
    const requested: string[] = [];
    return {
        requested,
        env: {
            ASSETS: {
                fetch: async (request: Request) => {
                    requested.push(request.url);
                    return new Response(null, { status: 404 });
                },
            },
        },
    };
}

async function get(path: string) {
    const assets = fakeAssets();
    const response = await worker.fetch(new Request(`${ORIGIN}${path}`), assets.env);
    return { response, requested: assets.requested };
}

describe('worker', () => {
    it.each([
        ['/copilot-overview', '/scenarios/mkg-copilot-overview-workshop'],
        ['/copilot-basic', '/scenarios/m365-copilot-hands-on-lab'],
        ['/copilot-basic/', '/scenarios/m365-copilot-hands-on-lab'],
        ['/Copilot-Basic', '/scenarios/m365-copilot-hands-on-lab'],
    ])('redirects the short link %s to %s', async (path, target) => {
        const { response, requested } = await get(path);
        expect(response.status).toBe(302);
        expect(response.headers.get('location')).toBe(`${ORIGIN}${target}`);
        expect(requested).toEqual([]);
    });

    it('passes any other path to the static assets', async () => {
        const { response, requested } = await get('/khong-co');
        expect(response.status).toBe(404);
        expect(requested).toEqual([`${ORIGIN}/khong-co`]);
    });
});
