const test = require('node:test'), assert = require('node:assert/strict');
const { canAssign, dispatchMessage } = require('../src/services/dispatch'); const { parseRange } = require('../src/services/reports'); const { buildSitemap, esc, robots, MAX_URLS } = require('../src/services/seo');
test('riders can be assigned only once the parcel is ready to leave the shop', () => {
  for (const s of ['ready_for_pickup', 'picked_up', 'out_for_delivery', 'failed_delivery']) assert.ok(canAssign(s), s);
  for (const s of ['pending_payment', 'paid', 'vendor_confirmed', 'delivered', 'completed', 'cancelled', 'refunded']) assert.ok(!canAssign(s), s);
});
test('dispatch message has pickup, drop-off, landmark and notes', () => {
  const m = dispatchMessage({ rider: { name: 'Tunde Bello' }, orderNumber: 'SM123', shop: { name: 'Ada Gadgets', location: 'Calabar' }, address: { street: '12 Ndidem Usang Iso Rd', area: 'Calabar South', state: 'Cross River', landmark: 'Total filling station', phone: '2348012345678' }, pickupNote: 'ask for Ada', dropoffNote: 'call first' });
  for (const part of ['Hello Tunde', 'SM123', 'PICKUP: Ada Gadgets, Calabar (ask for Ada)', 'DROP-OFF: 12 Ndidem Usang Iso Rd, Calabar South, Cross River, near Total filling station (call first)', 'Customer phone: 2348012345678']) assert.ok(m.includes(part), part);
});
test('dispatch message copes with missing optional fields', () => {
  const m = dispatchMessage({ rider: { name: 'Sam' }, orderNumber: 'SM1', shop: { name: 'S' }, address: { street: 'a b', area: 'c', state: 'd' } });
  assert.ok(!m.includes('undefined') && !m.includes('Customer phone') && m.includes('PICKUP: S\n'));
});
test('report range: defaults to last 30 days, validates format, order and size', () => {
  const now = new Date('2026-12-01T10:00:00Z'), d = parseRange(undefined, undefined, now);
  assert.equal(d.end.getTime(), now.getTime()); assert.equal(Math.round((d.end - d.start) / 86400000), 30);
  const r = parseRange('2026-11-01', '2026-11-30', now); assert.equal(r.start.toISOString(), '2026-11-01T00:00:00.000Z'); assert.equal(r.end.toISOString(), '2026-11-30T23:59:59.999Z');
  for (const [f, t] of [['11/01/2026', undefined], ['2026-12-05', '2026-12-01'], ['2024-01-01', '2026-12-01'], ['2026-13-45', undefined]]) assert.throws(() => parseRange(f, t, now), (e) => e.status === 400, `${f}..${t}`);
});
test('sitemap escapes XML, formats lastmod, and caps entries', () => {
  assert.equal(esc(`a&b<c>"d'`), 'a&amp;b&lt;c&gt;&quot;d&apos;');
  const x = buildSitemap([{ loc: 'https://x.ng/product/a&b', lastmod: '2026-11-30T12:00:00Z' }, { loc: 'https://x.ng/' }]);
  assert.ok(x.includes('<loc>https://x.ng/product/a&amp;b</loc><lastmod>2026-11-30</lastmod>')); assert.ok(x.includes('<url><loc>https://x.ng/</loc></url>')); assert.ok(x.startsWith('<?xml'));
  assert.equal((buildSitemap(Array.from({ length: MAX_URLS + 5 }, (_, i) => ({ loc: 'https://x.ng/' + i }))).match(/<url>/g) || []).length, MAX_URLS);
});
test('robots.txt hides the API and points to the sitemap', () => { const r = robots('https://x.ng', 'https://api.x.ng'); assert.ok(r.includes('Disallow: /api/') && r.includes('Sitemap: https://api.x.ng/sitemap.xml')); });
