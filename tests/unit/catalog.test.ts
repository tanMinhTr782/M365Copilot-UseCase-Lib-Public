import { describe, expect, it } from 'vitest';
import {
    APP_ORDER,
    appLabel,
    availableApps,
    countLabel,
    filterByApp,
    formatDuration,
    infoLine,
    listedScenarios,
    matchesQuery,
    normalize,
    searchText,
    sortScenarios,
} from '../../src/lib/catalog';
import type { Scenario } from '../../src/lib/scenario-schema';

// A scenario with only the fields under test set
function scenario(slug: string, title: string, order: number | null = null, hidden = false): Scenario {
    return {
        slug,
        url: `/scenarios/${slug}.html`,
        title,
        description: 'Mô tả',
        apps: ['outlook'],
        durationMinutes: null,
        exercises: null,
        keywords: [],
        order,
        hidden,
    };
}

// Slugs in the order sortScenarios returns them
function sortedSlugs(scenarios: Scenario[]): string[] {
    return sortScenarios(scenarios).map(item => item.slug);
}

describe('sortScenarios', () => {
    it('puts ordered scenarios first, smallest order first, including negatives', () => {
        expect(sortedSlugs([
            scenario('khong-order', 'A'),
            scenario('order-2', 'Z', 2),
            scenario('order-am', 'Y', -1),
            scenario('order-0', 'X', 0),
        ])).toEqual(['order-am', 'order-0', 'order-2', 'khong-order']);
    });

    it('breaks equal orders by title', () => {
        expect(sortedSlugs([
            scenario('c', 'Cuộc họp', 1),
            scenario('b', 'Báo cáo', 1),
        ])).toEqual(['b', 'c']);
    });

    it('sorts unordered scenarios by Vietnamese title, not by code point', () => {
        expect(sortedSlugs([
            scenario('e', 'Excel'),
            scenario('dd', 'Đánh giá'),
            scenario('d', 'Dịch email'),
            scenario('a2', 'Ảnh'),
            scenario('b', 'báo cáo'),
        ])).toEqual(['a2', 'b', 'd', 'dd', 'e']);
    });

    it('compares numbers inside titles by value', () => {
        expect(sortedSlugs([scenario('p10', 'Phần 10'), scenario('p2', 'Phần 2')])).toEqual(['p2', 'p10']);
    });

    it('does not change the input array', () => {
        const input = [scenario('b', 'B'), scenario('a', 'A')];
        sortScenarios(input);
        expect(input.map(item => item.slug)).toEqual(['b', 'a']);
    });
});

describe('listedScenarios', () => {
    it('drops hidden scenarios and sorts the rest', () => {
        const result = listedScenarios([
            scenario('b', 'B'),
            scenario('an', 'A ẩn', 0, true),
            scenario('a', 'A'),
        ]);
        expect(result.map(item => item.slug)).toEqual(['a', 'b']);
    });
});

describe('formatDuration', () => {
    it.each([
        [45, '45 phút'],
        [60, '1 giờ'],
        [120, '2 giờ'],
        [160, '2 giờ 40 phút'],
    ])('%i -> %s', (minutes, expected) => {
        expect(formatDuration(minutes)).toBe(expected);
    });
});

describe('appLabel', () => {
    it('gives every app a display name', () => {
        expect(APP_ORDER.map(appLabel)).toEqual(['Outlook', 'Teams', 'Word', 'PowerPoint', 'Excel', 'Copilot Chat', 'Agents']);
    });
});

describe('infoLine', () => {
    it('joins duration, exercises and apps in the fixed app order', () => {
        const item = { ...scenario('a', 'A'), durationMinutes: 160, exercises: 19, apps: ['excel', 'outlook'] as Scenario['apps'] };
        expect(infoLine(item)).toBe('2 giờ 40 phút · 19 bài tập · Outlook, Excel');
    });

    it('leaves out missing parts', () => {
        expect(infoLine(scenario('a', 'A'))).toBe('Outlook');
        expect(infoLine({ ...scenario('a', 'A'), exercises: 3 })).toBe('3 bài tập · Outlook');
    });
});

describe('normalize', () => {
    it('drops diacritics, maps đ to d and lowercases', () => {
        expect(normalize('Tóm Tắt Đánh giá đề xuất')).toBe('tom tat danh gia de xuat');
    });

    it('handles text written in decomposed form', () => {
        expect(normalize('tóm tắt')).toBe('tom tat');
    });
});

describe('matchesQuery', () => {
    const text = searchText({
        ...scenario('lab', 'Microsoft 365 Copilot - Hands-on Lab'),
        description: 'Khám phá Copilot trên Outlook và Teams.',
        keywords: ['tóm tắt email', 'đề xuất'],
        apps: ['outlook', 'copilot-chat'],
    });

    it.each(['tóm tắt email', 'tom tat email', 'TOM TAT', 'de xuat', 'đề xuất', 'copilot chat', 'outlook lab', ''])('matches %j', query => {
        expect(matchesQuery(text, query)).toBe(true);
    });

    it.each(['xyz', 'tom tat excel', 'powerpoint'])('does not match %j', query => {
        expect(matchesQuery(text, query)).toBe(false);
    });

    it('treats extra spaces as a single separator', () => {
        expect(matchesQuery(text, '  tom   tat  ')).toBe(true);
    });
});

describe('filterByApp', () => {
    const items = [{ id: 1, apps: ['outlook'] }, { id: 2, apps: ['excel', 'teams'] }];

    it('keeps everything for "all"', () => {
        expect(filterByApp(items, 'all').map(item => item.id)).toEqual([1, 2]);
    });

    it('keeps only items that use the app', () => {
        expect(filterByApp(items, 'teams').map(item => item.id)).toEqual([2]);
        expect(filterByApp(items, 'word')).toEqual([]);
    });
});

describe('availableApps', () => {
    it('lists only apps in use, in the fixed order', () => {
        const scenarios = [
            { ...scenario('a', 'A'), apps: ['agents', 'excel'] as Scenario['apps'] },
            { ...scenario('b', 'B'), apps: ['excel', 'outlook'] as Scenario['apps'] },
        ];
        expect(availableApps(scenarios)).toEqual(['outlook', 'excel', 'agents']);
    });
});

describe('countLabel', () => {
    it('formats the result count', () => {
        expect(countLabel(0)).toBe('0 kịch bản');
        expect(countLabel(1)).toBe('1 kịch bản');
    });
});
