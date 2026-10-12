// Static files are served before this runs, so it only sees paths with no matching file.
// html_handling is "none" (to keep the .html URLs), which leaves "/" without a file: serve /index.html.
export default {
    async fetch(request, env) {
        const url = new URL(request.url);
        if (url.pathname === '/') return env.ASSETS.fetch(new URL('/index.html', url));
        return env.ASSETS.fetch(request);
    },
};
