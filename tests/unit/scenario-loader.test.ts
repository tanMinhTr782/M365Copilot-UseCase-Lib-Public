import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { invalidMetadataError, isScenarioFile, loadScenarios } from '../../src/lib/scenario-loader';

// A scenario file; pass extra head markup, or replace the apps tag
function scenarioHtml(title: string, extraHead = '', apps = '<meta name="scenario:apps" content="outlook">'): string {
    return `<html><head><title>${title}</title><meta name="description" content="Mô tả">${apps}${extraHead}</head></html>`;
}

let dir: string;

beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'scenarios-'));
});

afterEach(async () => {
    await rm(dir, { recursive: true, force: true });
});

// Write files into the temporary scenarios folder
async function writeFiles(files: Record<string, string>): Promise<void> {
    for (const [name, content] of Object.entries(files)) {
        await writeFile(path.join(dir, name), content, 'utf8');
    }
}

describe('isScenarioFile', () => {
    it.each([
        ['tom-tat.html', true],
        ['_template.html', false],
        ['_draft.html', false],
        ['ghi-chu.txt', false],
        ['anh.png', false],
    ])('%s -> %s', (name, expected) => {
        expect(isScenarioFile(name)).toBe(expected);
    });
});

describe('loadScenarios', () => {
    it('returns nothing when the folder does not exist', async () => {
        expect(await loadScenarios(path.join(dir, 'missing'), 'public/scenarios')).toEqual({ scenarios: [], errors: [] });
    });

    it('reads valid files and skips drafts and non-HTML files, even broken ones', async () => {
        await writeFiles({
            'tom-tat-email.html': scenarioHtml('Tóm tắt email'),
            '_draft.html': '<html><head></head></html>',
            '_template.html': scenarioHtml('Mẫu', '', ''),
            'ghi-chu.txt': 'not a scenario',
        });
        const result = await loadScenarios(dir, 'public/scenarios');
        expect(result.errors).toEqual([]);
        expect(result.scenarios.map(scenario => scenario.slug)).toEqual(['tom-tat-email']);
    });

    it('still validates hidden scenarios and returns them flagged', async () => {
        await writeFiles({
            'an-hop-le.html': scenarioHtml('Ẩn', '<meta name="scenario:hidden" content="true">'),
            'an-loi.html': scenarioHtml('Ẩn lỗi', '<meta name="scenario:hidden" content="true">', ''),
        });
        const result = await loadScenarios(dir, 'public/scenarios');
        expect(result.scenarios).toMatchObject([{ slug: 'an-hop-le', hidden: true }]);
        expect(result.errors).toEqual(['public/scenarios/an-loi.html: thiếu scenario:apps']);
    });

    it('collects errors from every file, prefixed with the file path', async () => {
        await writeFiles({
            'b-thieu-apps.html': scenarioHtml('B', '', ''),
            'a-hop-le.html': scenarioHtml('A'),
            'c-sai.html': scenarioHtml('C', '<meta name="scenario:duration" content="0">', '<meta name="scenario:apps" content="slack">'),
        });
        const result = await loadScenarios(dir, 'public/scenarios');
        expect(result.scenarios.map(scenario => scenario.slug)).toEqual(['a-hop-le']);
        expect(result.errors).toEqual([
            'public/scenarios/b-thieu-apps.html: thiếu scenario:apps',
            'public/scenarios/c-sai.html: app không hợp lệ "slack" trong scenario:apps, chỉ dùng: outlook, teams, word, powerpoint, excel, copilot-chat, agents',
            'public/scenarios/c-sai.html: scenario:duration phải là số nguyên dương (phút)',
        ]);
    });
});

describe('invalidMetadataError', () => {
    it('lists every error and carries no stack trace', () => {
        const error = invalidMetadataError(['public/scenarios/a.html: thiếu scenario:apps', 'public/scenarios/b.html: thiếu <title>']);
        expect(error.message).toBe([
            'Metadata kịch bản không hợp lệ:',
            '  - public/scenarios/a.html: thiếu scenario:apps',
            '  - public/scenarios/b.html: thiếu <title>',
        ].join('\n'));
        expect(error.stack).toBe('');
    });
});
