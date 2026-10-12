import { countLabel, matchesQuery } from '../lib/catalog';

interface Row {
    element: HTMLElement;
    search: string;
}

// Wire up search on the library page; the list itself is already in the HTML
export function initLibrary(): void {
    const list = document.querySelector<HTMLElement>('[data-scenario-list]');
    const input = document.querySelector<HTMLInputElement>('[data-search-input]');
    const count = document.querySelector<HTMLElement>('[data-result-count]');
    const empty = document.querySelector<HTMLElement>('[data-empty-state]');
    if (!list || !input || !count || !empty) return;

    const rows: Row[] = [...list.querySelectorAll<HTMLElement>('[data-scenario-row]')].map(element => ({
        element,
        search: element.dataset.search ?? '',
    }));

    // Show the rows that match the search
    function update(): void {
        const visible = rows.filter(row => matchesQuery(row.search, input!.value));
        for (const row of rows) row.element.hidden = !visible.includes(row);
        count!.textContent = countLabel(visible.length);
        list!.hidden = visible.length === 0;
        empty!.hidden = visible.length > 0;
    }

    input.addEventListener('input', update);

    for (const control of document.querySelectorAll<HTMLElement>('[data-library-control]')) control.hidden = false;
    update();
}
