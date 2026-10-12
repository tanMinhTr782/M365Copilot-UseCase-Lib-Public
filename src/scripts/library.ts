import { countLabel, filterByApp, matchesQuery } from '../lib/catalog';

interface Row {
    element: HTMLElement;
    apps: string[];
    search: string;
}

// Wire up search and the app filter on the library page; the list itself is already in the HTML
export function initLibrary(): void {
    const list = document.querySelector<HTMLElement>('[data-scenario-list]');
    const input = document.querySelector<HTMLInputElement>('[data-search-input]');
    const count = document.querySelector<HTMLElement>('[data-result-count]');
    const empty = document.querySelector<HTMLElement>('[data-empty-state]');
    const chips = [...document.querySelectorAll<HTMLButtonElement>('[data-app]')];
    if (!list || !input || !count || !empty) return;

    const rows: Row[] = [...list.querySelectorAll<HTMLElement>('[data-scenario-row]')].map(element => ({
        element,
        apps: (element.dataset.apps ?? '').split(' ').filter(Boolean),
        search: element.dataset.search ?? '',
    }));
    let app = 'all';

    // Show the rows that pass both the app filter and the search
    function update(): void {
        const visible = new Set(filterByApp(rows, app).filter(row => matchesQuery(row.search, input!.value)));
        for (const row of rows) row.element.hidden = !visible.has(row);
        count!.textContent = countLabel(visible.size);
        list!.hidden = visible.size === 0;
        empty!.hidden = visible.size > 0;
    }

    input.addEventListener('input', update);
    for (const chip of chips) {
        chip.addEventListener('click', () => {
            app = chip.dataset.app ?? 'all';
            for (const other of chips) other.setAttribute('aria-pressed', String(other === chip));
            update();
        });
    }

    for (const control of document.querySelectorAll<HTMLElement>('[data-library-control]')) control.hidden = false;
    update();
}
