// Deployed on a zone Route over the existing Tunnel DNS record.
// fetch(request) reaches that origin; do not use global_fetch_strictly_public.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const lab = path === '/lab' || path.startsWith('/lab/') ||
      path.startsWith('/api/') || path.startsWith('/modules/') || path === '/style.css';
    const weights = /^\/assets\/models\/gan-generator-weights(?:-[a-f0-9]{16})?\.json$/.test(path);
    if (lab || weights) {
      try {
        const versioned = /-[a-f0-9]{16}\.json$/.test(path);
        const upstream = await fetch(request, weights && versioned && request.method === 'GET'
          ? {cf: {cacheEverything: true, cacheTtlByStatus: {'200-299': 31536000, '300-599': 0}}}
          : {cf: {cacheTtl: 0}});
        const response = new Response(upstream.body, upstream);
        response.headers.set('X-Hosting-Source', 'portfolio-backend');
        if (lab || !upstream.ok) response.headers.set('Cache-Control', 'no-store');
        return response;
      } catch {
        return new Response(path.startsWith('/api/')
          ? JSON.stringify({error: 'The lab is temporarily unavailable. Please try again later.'})
          : 'This resource is temporarily unavailable. Please try again later.', {
          status: 503,
          headers: {'Content-Type': path.startsWith('/api/') ? 'application/json' : 'text/plain; charset=utf-8', 'Cache-Control': 'no-store'},
        });
      }
    }
    return env.ASSETS.fetch(request);
  },
};
