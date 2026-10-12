import { describe, expect, it } from 'vitest';
import { decodeEntities, readMeta } from '../../src/lib/scenario-meta';

// Wrap head markup in a minimal document
function page(head: string, body = ''): string {
    return `<!doctype html><html><head>${head}</head><body>${body}</body></html>`;
}

describe('readMeta', () => {
    it('reads the title and named meta tags', () => {
        const result = readMeta(page(`
            <title>Tóm tắt email</title>
            <meta name="description" content="Mô tả ngắn">
            <meta name="scenario:apps" content="outlook">
        `));
        expect(result.title).toBe('Tóm tắt email');
        expect(result.meta).toEqual({ description: 'Mô tả ngắn', 'scenario:apps': 'outlook' });
    });

    it('does not depend on attribute order or quote style', () => {
        const result = readMeta(page(`
            <meta content='Nháy đơn' name='description'>
            <meta content="outlook" NAME="scenario:apps"/>
            <meta name=scenario:duration content=45>
        `));
        expect(result.meta).toEqual({
            description: 'Nháy đơn',
            'scenario:apps': 'outlook',
            'scenario:duration': '45',
        });
    });

    it('decodes entities and collapses whitespace', () => {
        const result = readMeta(page(`
            <title>  Word &amp;
                PowerPoint </title>
            <meta name="description" content="Dùng &quot;Copilot&quot; &#38; Teams&#x21;">
        `));
        expect(result.title).toBe('Word & PowerPoint');
        expect(result.meta['description']).toBe('Dùng "Copilot" & Teams!');
    });

    it('ignores meta tags outside the head and inside comments', () => {
        const result = readMeta(page(
            '<!-- <meta name="scenario:hidden" content="true"> -->',
            '<script type="text/markdown"><meta name="scenario:apps" content="excel"></script>',
        ));
        expect(result.meta).toEqual({});
    });

    it('keeps the first of two meta tags with the same name', () => {
        const result = readMeta(page(`
            <meta name="description" content="Đầu tiên">
            <meta name="description" content="Thứ hai">
        `));
        expect(result.meta['description']).toBe('Đầu tiên');
    });

    it('returns a null title when there is none', () => {
        expect(readMeta(page('<meta charset="utf-8">')).title).toBeNull();
    });
});

describe('decodeEntities', () => {
    it('leaves unknown or invalid entities untouched', () => {
        expect(decodeEntities('&unknown; &#0; a & b')).toBe('&unknown; &#0; a & b');
    });

    it('decodes decimal and hex code points', () => {
        expect(decodeEntities('&#273;&#x110;')).toBe('đĐ');
    });
});
