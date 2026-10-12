export interface PageMeta {
    title: string | null;
    meta: Record<string, string>;
}

const NAMED_ENTITIES: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
};

// Matches name="value", name='value' and name=value attribute forms
const ATTRIBUTE_PATTERN = /([^\s"'=<>/]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;

// Read <title> and every named <meta> tag from the document head
export function readMeta(html: string): PageMeta {
    const head = extractHead(html);
    const titleMatch = /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(head);
    const meta: Record<string, string> = {};

    for (const [tag] of head.matchAll(/<meta\b[^>]*>/gi)) {
        const attributes = readAttributes(tag);
        const name = attributes['name']?.toLowerCase();
        const content = attributes['content'];
        // First occurrence wins, like most HTML consumers
        if (name === undefined || content === undefined || name in meta) continue;
        meta[name] = cleanText(content);
    }

    const title = titleMatch?.[1];
    return { title: title === undefined ? null : cleanText(title), meta };
}

// Decode the HTML entities authors are likely to use in titles and descriptions
export function decodeEntities(text: string): string {
    return text.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (match, code: string) => {
        if (code.startsWith('#')) {
            const isHex = code[1] === 'x' || code[1] === 'X';
            const value = Number.parseInt(code.slice(isHex ? 2 : 1), isHex ? 16 : 10);
            return value > 0 && value <= 0x10ffff ? String.fromCodePoint(value) : match;
        }
        return NAMED_ENTITIES[code.toLowerCase()] ?? match;
    });
}

// Only look before </head> (or <body>), so markup inside the page body is never read as metadata
function extractHead(html: string): string {
    const withoutComments = html.replace(/<!--[\s\S]*?-->/g, '');
    const end = withoutComments.search(/<\/head\s*>|<body\b/i);
    return end === -1 ? withoutComments : withoutComments.slice(0, end);
}

// Collect a tag's attributes; names are lower-cased, values are raw (not yet decoded)
function readAttributes(tag: string): Record<string, string> {
    const attributes: Record<string, string> = {};
    for (const match of tag.slice('<meta'.length).matchAll(ATTRIBUTE_PATTERN)) {
        const [, name, doubleQuoted, singleQuoted, unquoted] = match;
        if (name === undefined) continue;
        attributes[name.toLowerCase()] = doubleQuoted ?? singleQuoted ?? unquoted ?? '';
    }
    return attributes;
}

// Decode entities, collapse runs of whitespace and trim
function cleanText(text: string): string {
    return decodeEntities(text).replace(/\s+/g, ' ').trim();
}
