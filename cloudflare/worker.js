// Short links to share in class, each pointing at a scenario page.
// The browser keeps the #fragment across the redirect, so /copilot-basic#lab-2 opens part 2.
export const SHORT_LINKS = {
    '/copilot-overview': '/scenarios/mkg-copilot-overview-workshop',
    '/copilot-basic': '/scenarios/m365-copilot-hands-on-lab',
};

// Static files are served before this runs, so it only sees paths with no matching file
export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        // Accept /Copilot-Basic and /copilot-basic/ too
        const path = url.pathname.toLowerCase().replace(/\/+$/, '');
        const target = SHORT_LINKS[path];
        // 302, not 301, so a short link can point somewhere else later without browsers remembering the old target
        if (target) return Response.redirect(new URL(target, url).href, 302);
        return env.ASSETS.fetch(request);
    },
};
