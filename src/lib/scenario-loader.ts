import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Loader, LoaderContext } from 'astro/loaders';
import { parseScenario, type Scenario } from './scenario-schema';

export interface LoadResult {
    scenarios: Scenario[];
    errors: string[];
}

// Scenario files are *.html; names starting with "_" are drafts or templates
export function isScenarioFile(fileName: string): boolean {
    return fileName.endsWith('.html') && !fileName.startsWith('_');
}

// Read every scenario in a folder. Errors are collected rather than thrown,
// so an author sees every problem in one build
export async function loadScenarios(dir: string, displayDir: string): Promise<LoadResult> {
    let fileNames: string[];
    try {
        fileNames = await readdir(dir);
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return { scenarios: [], errors: [] };
        throw error;
    }

    const scenarios: Scenario[] = [];
    const errors: string[] = [];
    for (const fileName of fileNames.filter(isScenarioFile).sort()) {
        const html = await readFile(path.join(dir, fileName), 'utf8');
        const result = parseScenario(fileName.slice(0, -'.html'.length), html);
        if (result.ok) {
            scenarios.push(result.scenario);
        } else {
            errors.push(...result.errors.map(message => `${displayDir}/${fileName}: ${message}`));
        }
    }
    return { scenarios, errors };
}

// Astro content loader for public/scenarios/*.html
export function scenarioLoader(): Loader {
    return {
        name: 'scenario-loader',
        load: async context => {
            const dir = fileURLToPath(new URL('scenarios/', context.config.publicDir));
            const displayDir = path.relative(fileURLToPath(context.config.root), dir).split(path.sep).join('/');

            await syncStore(context, dir, displayDir);

            // In dev, reload the list when a scenario file is added, changed or removed
            context.watcher?.add(dir);
            context.watcher?.on('all', (_event, changedPath) => {
                if (path.dirname(path.resolve(changedPath)) !== path.resolve(dir)) return;
                syncStore(context, dir, displayDir).catch((error: unknown) => {
                    context.logger.error(error instanceof Error ? error.message : String(error));
                });
            });
        },
    };
}

// One error listing every problem. The stack is dropped because Astro would
// print it, and it points at loader code rather than at the author's file
export function invalidMetadataError(errors: string[]): Error {
    const error = new Error(`Metadata kịch bản không hợp lệ:\n${errors.map(message => `  - ${message}`).join('\n')}`);
    error.stack = '';
    return error;
}

// Replace the collection's entries with what is on disk; fail if any file is invalid
async function syncStore(context: LoaderContext, dir: string, displayDir: string): Promise<void> {
    const { scenarios, errors } = await loadScenarios(dir, displayDir);
    if (errors.length > 0) {
        throw invalidMetadataError(errors);
    }

    context.store.clear();
    for (const scenario of scenarios) {
        const filePath = `${displayDir}/${scenario.slug}.html`;
        const data = await context.parseData({ id: scenario.slug, data: scenario, filePath });
        context.store.set({ id: scenario.slug, data, filePath });
    }
}
