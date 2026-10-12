import { APP_IDS, type AppId, type Scenario } from './scenario-schema';

// Fixed order of apps in the filter and in each row's info line
export const APP_ORDER: readonly AppId[] = APP_IDS;

const APP_LABELS: Record<AppId, string> = {
    outlook: 'Outlook',
    teams: 'Teams',
    word: 'Word',
    powerpoint: 'PowerPoint',
    excel: 'Excel',
    'copilot-chat': 'Copilot Chat',
    agents: 'Agents',
};

const titleCollator = new Intl.Collator('vi', { sensitivity: 'base', numeric: true });

// Display name of an app, e.g. "copilot-chat" -> "Copilot Chat"
export function appLabel(app: AppId): string {
    return APP_LABELS[app];
}

// Minutes as Vietnamese text: 45 -> "45 phút", 120 -> "2 giờ", 160 -> "2 giờ 40 phút"
export function formatDuration(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (hours === 0) return `${rest} phút`;
    return rest === 0 ? `${hours} giờ` : `${hours} giờ ${rest} phút`;
}

// The row's info line, e.g. "2 giờ 40 phút · 19 bài tập · Outlook, Teams"; missing parts are left out
export function infoLine(scenario: Scenario): string {
    const parts: string[] = [];
    if (scenario.durationMinutes !== null) parts.push(formatDuration(scenario.durationMinutes));
    if (scenario.exercises !== null) parts.push(`${scenario.exercises} bài tập`);
    parts.push(sortApps(scenario.apps).map(appLabel).join(', '));
    return parts.join(' · ');
}

// Result count shown above the list
export function countLabel(count: number): string {
    return `${count} kịch bản`;
}

// Strip Vietnamese diacritics so "tom tat" matches "tóm tắt"
export function normalize(text: string): string {
    return text
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase();
}

// Every query word must appear somewhere in the scenario's searchable text
export function matchesQuery(searchText: string, query: string): boolean {
    const words = normalize(query).split(/\s+/).filter(Boolean);
    return words.every(word => searchText.includes(word));
}

// Precomputed, normalized text a row is searched by: title, description, keywords and app names
export function searchText(scenario: Scenario): string {
    const parts = [scenario.title, scenario.description, ...scenario.keywords, ...scenario.apps.map(appLabel)];
    return normalize(parts.join(' ')).replace(/\s+/g, ' ').trim();
}

// Items that use the given app; "all" keeps everything
export function filterByApp<T extends { apps: readonly string[] }>(items: readonly T[], app: string): T[] {
    return app === 'all' ? [...items] : items.filter(item => item.apps.includes(app));
}

// Apps used by at least one scenario, in APP_ORDER
export function availableApps(scenarios: readonly Scenario[]): AppId[] {
    const used = new Set(scenarios.flatMap(scenario => scenario.apps));
    return APP_ORDER.filter(app => used.has(app));
}

// Apps in APP_ORDER rather than the order the author wrote them
function sortApps(apps: readonly AppId[]): AppId[] {
    return APP_ORDER.filter(app => apps.includes(app));
}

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
