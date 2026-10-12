import { z } from 'astro/zod';
import { readMeta } from './scenario-meta';

// Allowed apps, in the fixed order the library filter shows them
export const APP_IDS = ['outlook', 'teams', 'word', 'powerpoint', 'excel', 'copilot-chat', 'agents'] as const;
export type AppId = (typeof APP_IDS)[number];

export const MAX_DESCRIPTION_LENGTH = 160;
export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// Shape of a scenario once read and validated; also the content collection schema
export const scenarioSchema = z.object({
    slug: z.string(),
    url: z.string(),
    title: z.string(),
    description: z.string(),
    apps: z.array(z.enum(APP_IDS)),
    durationMinutes: z.number().int().nullable(),
    exercises: z.number().int().nullable(),
    keywords: z.array(z.string()),
    order: z.number().int().nullable(),
    hidden: z.boolean(),
});
export type Scenario = z.infer<typeof scenarioSchema>;

export type ParseResult =
    | { ok: true; scenario: Scenario }
    | { ok: false; errors: string[] };

// Count characters the way an author sees them, so "ắ" counts as one
export function countCharacters(text: string): number {
    return [...text.normalize('NFC')].length;
}

// Split a comma-separated meta value into trimmed, non-empty items
function splitList(value: string): string[] {
    return value.split(',').map(item => item.trim()).filter(Boolean);
}

// A required text field; a missing tag and an empty one get different messages
function requiredText(field: string) {
    return z.string({ error: `thiếu ${field}` }).min(1, `${field} đang rỗng`);
}

// An optional whole number written as plain digits; absent becomes null
function optionalInteger(field: string, pattern: RegExp, rule: string) {
    return z
        .string()
        .regex(pattern, `${field} phải là ${rule}`)
        .transform(Number)
        .optional()
        .transform(value => value ?? null);
}

// Raw <title>/<meta> values in, typed scenario fields out
const metaInputSchema = z.object({
    title: requiredText('<title>'),
    description: requiredText('description').refine(
        text => countCharacters(text) <= MAX_DESCRIPTION_LENGTH,
        { error: issue => `description dài ${countCharacters(String(issue.input))} ký tự, tối đa ${MAX_DESCRIPTION_LENGTH}` },
    ),
    'scenario:apps': z
        .string({ error: 'thiếu scenario:apps' })
        .transform(splitList)
        .pipe(
            z
                .array(z.enum(APP_IDS, {
                    error: issue => `app không hợp lệ "${String(issue.input)}" trong scenario:apps, chỉ dùng: ${APP_IDS.join(', ')}`,
                }))
                .min(1, 'scenario:apps đang rỗng'),
        )
        .transform(apps => [...new Set(apps)]),
    'scenario:duration': optionalInteger('scenario:duration', /^[1-9][0-9]*$/, 'số nguyên dương (phút)'),
    'scenario:exercises': optionalInteger('scenario:exercises', /^[0-9]+$/, 'số nguyên ≥ 0'),
    'scenario:order': optionalInteger('scenario:order', /^-?[0-9]+$/, 'số nguyên'),
    'scenario:keywords': z.string().optional().transform(value => (value === undefined ? [] : splitList(value))),
    'scenario:hidden': z
        .enum(['true', 'false'], { error: 'scenario:hidden chỉ nhận "true" hoặc "false"' })
        .optional()
        .transform(value => value === 'true'),
});

// Turn one scenario file into a validated Scenario, or readable error messages
export function parseScenario(slug: string, html: string): ParseResult {
    const errors: string[] = [];
    if (!SLUG_PATTERN.test(slug)) {
        errors.push(`tên file "${slug}" không hợp lệ, chỉ dùng chữ thường, số và dấu gạch ngang (ví dụ: tom-tat-email)`);
    }

    const { title, meta } = readMeta(html);
    const parsed = metaInputSchema.safeParse({ ...meta, title: title ?? undefined });
    if (!parsed.success) {
        errors.push(...parsed.error.issues.map(issue => issue.message));
    }
    if (!parsed.success || errors.length > 0) {
        return { ok: false, errors };
    }

    const fields = parsed.data;
    return {
        ok: true,
        scenario: {
            slug,
            url: `/scenarios/${slug}.html`,
            title: fields.title,
            description: fields.description,
            apps: fields['scenario:apps'],
            durationMinutes: fields['scenario:duration'],
            exercises: fields['scenario:exercises'],
            keywords: fields['scenario:keywords'],
            order: fields['scenario:order'],
            hidden: fields['scenario:hidden'],
        },
    };
}
