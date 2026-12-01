// Pure sitemap/robots builders.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
const MAX_URLS = 50000; // sitemap protocol limit per file
function buildSitemap(entries) {
  const rows = entries.slice(0, MAX_URLS).map((e) => `<url><loc>${esc(e.loc)}</loc>${e.lastmod ? `<lastmod>${new Date(e.lastmod).toISOString().slice(0, 10)}</lastmod>` : ''}</url>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rows}</urlset>`;
}
const robots = (frontendUrl, apiUrl) => `User-agent: *\nDisallow: /api/\nSitemap: ${apiUrl}/sitemap.xml\n`;
module.exports = { esc, buildSitemap, robots, MAX_URLS };
