import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { countCharacters, parseScenario } from '../../src/lib/scenario-schema';

const validHtml = readFileSync(new URL('../fixtures/scenarios/valid.html', import.meta.url), 'utf8');

const BASE_TAGS = {
    title: '<title>Tóm tắt email</title>',
    description: '<meta name="description" content="Tóm tắt chuỗi email dài bằng Copilot.">',
    apps: '<meta name="scenario:apps" content="outlook">',
};

// Minimal valid page; pass a key of BASE_TAGS as null to drop that tag, or a string to replace it
function page(overrides: Partial<Record<keyof typeof BASE_TAGS, string | null>> = {}, extraHead = ''): string {
    const tags = { ...BASE_TAGS, ...overrides };
    return `<html><head>
        ${tags.title ?? ''}
        ${tags.description ?? ''}
        ${tags.apps ?? ''}
        ${extraHead}
    </head><body></body></html>`;
}

// Meta tag markup for one name/content pair
function meta(name: string, content: string): string {
    return `<meta name="${name}" content="${content}">`;
}

// Errors from parsing, or an empty list when the file is valid
function errorsFor(html: string, slug = 'tom-tat-email'): string[] {
    const result = parseScenario(slug, html);
    return result.ok ? [] : result.errors;
}

// The scenario from parsing a file that must be valid
function scenarioFor(html: string) {
    const result = parseScenario('tom-tat-email', html);
    if (!result.ok) throw new Error(`expected a valid file, got: ${result.errors.join('; ')}`);
    return result.scenario;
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
        expect(scenarioFor(page())).toMatchObject({
            durationMinutes: null,
            exercises: null,
            keywords: [],
            order: null,
            hidden: false,
        });
    });

    describe('title', () => {
        it('reports a missing title', () => {
            expect(errorsFor(page({ title: null }))).toEqual(['thiếu <title>']);
        });

        it('reports a title that is only whitespace', () => {
            expect(errorsFor(page({ title: '<title>   </title>' }))).toEqual(['<title> đang rỗng']);
        });
    });

    describe('description', () => {
        it('reports a missing description', () => {
            expect(errorsFor(page({ description: null }))).toEqual(['thiếu description']);
        });

        it('reports an empty description', () => {
            expect(errorsFor(page({ description: meta('description', '') }))).toEqual(['description đang rỗng']);
        });

        it('accepts 160 characters counted after NFC, even when written decomposed', () => {
            const decomposed = 'ắ'.repeat(160);
            expect(countCharacters(decomposed)).toBe(160);
            expect(errorsFor(page({ description: meta('description', decomposed) }))).toEqual([]);
        });

        it('reports a description over 160 characters with its length', () => {
            const tooLong = 'ắ'.repeat(161);
            expect(errorsFor(page({ description: meta('description', tooLong) }))).toEqual([
                'description dài 161 ký tự, tối đa 160',
            ]);
        });
    });

    describe('scenario:apps', () => {
        it('reports a missing scenario:apps', () => {
            expect(errorsFor(page({ apps: null }))).toEqual(['thiếu scenario:apps']);
        });

        it.each(['', ' , ,'])('reports an empty list (%j)', content => {
            expect(errorsFor(page({ apps: meta('scenario:apps', content) }))).toEqual(['scenario:apps đang rỗng']);
        });

        it('reports each unknown app and lists the allowed ones', () => {
            expect(errorsFor(page({ apps: meta('scenario:apps', 'outlook, slack, Teams') }))).toEqual([
                'app không hợp lệ "slack" trong scenario:apps, chỉ dùng: outlook, teams, word, powerpoint, excel, copilot-chat, agents',
                'app không hợp lệ "Teams" trong scenario:apps, chỉ dùng: outlook, teams, word, powerpoint, excel, copilot-chat, agents',
            ]);
        });

        it('trims spaces and drops duplicates, keeping the author order', () => {
            const html = page({ apps: meta('scenario:apps', ' teams ,outlook, teams') });
            expect(scenarioFor(html).apps).toEqual(['teams', 'outlook']);
        });
    });

    describe('slug', () => {
        it.each(['Tom-tat', 'tom_tat', 'tom--tat', '-tom', 'tom-', 'tóm-tắt', ''])('rejects %j', slug => {
            expect(errorsFor(page(), slug)).toEqual([
                `tên file "${slug}" không hợp lệ, chỉ dùng chữ thường, số và dấu gạch ngang (ví dụ: tom-tat-email)`,
            ]);
        });

        it.each(['tom-tat-email', 'm365-copilot', 'a1'])('accepts %j', slug => {
            expect(errorsFor(page(), slug)).toEqual([]);
        });
    });

    describe('numbers', () => {
        it('reads valid numbers', () => {
            const html = page({}, [
                meta('scenario:duration', '45'),
                meta('scenario:exercises', '0'),
                meta('scenario:order', '-3'),
            ].join(''));
            expect(scenarioFor(html)).toMatchObject({ durationMinutes: 45, exercises: 0, order: -3 });
        });

        it.each(['0', '-5', '4.5', '45 phút', '', '045'])('rejects scenario:duration %j', value => {
            expect(errorsFor(page({}, meta('scenario:duration', value)))).toEqual([
                'scenario:duration phải là số nguyên dương (phút)',
            ]);
        });

        it.each(['-1', '2.0', 'mười'])('rejects scenario:exercises %j', value => {
            expect(errorsFor(page({}, meta('scenario:exercises', value)))).toEqual([
                'scenario:exercises phải là số nguyên ≥ 0',
            ]);
        });

        it.each(['1.5', '+2', 'đầu'])('rejects scenario:order %j', value => {
            expect(errorsFor(page({}, meta('scenario:order', value)))).toEqual(['scenario:order phải là số nguyên']);
        });
    });

    describe('scenario:hidden', () => {
        it.each([['true', true], ['false', false]])('reads %j', (value, expected) => {
            expect(scenarioFor(page({}, meta('scenario:hidden', value))).hidden).toBe(expected);
        });

        it.each(['yes', 'TRUE', '1', ''])('rejects %j', value => {
            expect(errorsFor(page({}, meta('scenario:hidden', value)))).toEqual([
                'scenario:hidden chỉ nhận "true" hoặc "false"',
            ]);
        });
    });

    it('splits keywords and drops blank items', () => {
        const html = page({}, meta('scenario:keywords', 'tóm tắt,, dịch email , '));
        expect(scenarioFor(html).keywords).toEqual(['tóm tắt', 'dịch email']);
    });

    it('reports every problem in a file at once', () => {
        const html = page({ title: null, apps: meta('scenario:apps', 'slack') }, meta('scenario:duration', '0'));
        expect(errorsFor(html, 'Bad_Name')).toHaveLength(4);
    });
});
