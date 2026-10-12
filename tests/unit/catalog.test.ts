import { describe, expect, it } from 'vitest';
import { listedScenarios, sortScenarios } from '../../src/lib/catalog';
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
