import type { Scenario } from './scenario-schema';

const titleCollator = new Intl.Collator('vi', { sensitivity: 'base', numeric: true });

// Scenarios with an order come first (smallest first); ties and the rest go by title
export function sortScenarios(scenarios: readonly Scenario[]): Scenario[] {
    return [...scenarios].sort((a, b) => {
        if (a.order !== b.order) {
            if (a.order === null) return 1;
            if (b.order === null) return -1;
            return a.order - b.order;
        }
        return titleCollator.compare(a.title, b.title) || a.slug.localeCompare(b.slug);
    });
}

// What the library page lists: hidden scenarios dropped, then sorted
export function listedScenarios(scenarios: readonly Scenario[]): Scenario[] {
    return sortScenarios(scenarios.filter(scenario => !scenario.hidden));
}
