import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseScenario } from '../../src/lib/scenario-schema';

const validHtml = readFileSync(new URL('../fixtures/scenarios/valid.html', import.meta.url), 'utf8');

// Minimal valid head plus any extra tags under test
function page(extraHead = ''): string {
    return `<html><head>
        <title>Tóm tắt email</title>
        <meta name="description" content="Tóm tắt chuỗi email dài bằng Copilot.">
        <meta name="scenario:apps" content="outlook">
        ${extraHead}
    </head><body></body></html>`;
}

describe('parseScenario', () => {
    it('turns a valid file into a Scenario', () => {
        const result = parseScenario('m365-copilot-hands-on-lab', validHtml);
        expect(result).toEqual({
            ok: true,
            scenario: {
                slug: 'm365-copilot-hands-on-lab',
                url: '/scenarios/m365-copilot-hands-on-lab.html',
                title: 'Microsoft 365 Copilot - Hands-on Lab',
                description: 'Khám phá và áp dụng Copilot vào công việc hằng ngày trên Outlook, Teams, Office và AI Agent.',
                apps: ['outlook', 'teams', 'word', 'powerpoint', 'excel', 'copilot-chat', 'agents'],
                durationMinutes: 160,
                exercises: 19,
                keywords: ['tóm tắt email', 'dịch email', 'biên bản cuộc họp'],
                order: null,
                hidden: false,
            },
        });
    });

    it('uses null or empty defaults for optional fields', () => {
        const result = parseScenario('tom-tat-email', page());
        expect(result.ok && result.scenario).toMatchObject({
            durationMinutes: null,
            exercises: null,
            keywords: [],
            order: null,
            hidden: false,
        });
    });

    it('reports a missing scenario:apps', () => {
        const html = page().replace('<meta name="scenario:apps" content="outlook">', '');
        expect(parseScenario('tom-tat-email', html)).toEqual({ ok: false, errors: ['thiếu scenario:apps'] });
    });
});
