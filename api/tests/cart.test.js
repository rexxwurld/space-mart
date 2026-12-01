const test = require('node:test'), assert = require('node:assert/strict');
const { resolveLine, buildOrderPlan } = require('../src/services/pricing'); const { pickZone } = require('../src/services/delivery'); const { needsReview } = require('../src/services/moderation');
const shop = (id, status = 'active') => ({ _id: id, status });
const prod = (o = {}) => ({ _id: 'p1', title: 'Item', price: 10000, stock: 5, status: 'active', variants: [], category: { commissionRate: null }, shop: shop('s1'), ...o });
const OPTS = { globalRate: 0.1, feePerShop: 150000 };

test('prices come from the database; a client-sent price is ignored', () => {
  const plan = buildOrderPlan([{ product: prod(), qty: 2, price: 1, unitPrice: 1, total: 1 }], OPTS);
  assert.equal(plan.itemsTotal, 20000); assert.equal(plan.total, 20000 + 150000);
});
test('variant price overrides the product price; stock is per variant', () => {
  const p = prod({ variants: [{ _id: 'v1', label: 'XL', price: 12000, stock: 1 }, { _id: 'v2', label: 'M', stock: 9 }] });
  assert.equal(resolveLine(p, 'v1', 1).unitPrice, 12000); assert.equal(resolveLine(p, 'v2', 3).unitPrice, 10000);
  assert.equal(resolveLine(p, 'v1', 2).available, false); assert.equal(resolveLine(p, 'v2', 9).available, true);
});
test('a product with variants needs a valid option', () => {
  const p = prod({ variants: [{ _id: 'v1', label: 'XL', stock: 1 }] });
  assert.throws(() => resolveLine(p, undefined, 1), (e) => e.status === 400); assert.throws(() => resolveLine(p, 'nope', 1), (e) => e.status === 400);
});
test('bad quantities are rejected', () => { for (const q of [0, -1, 1.5, '2']) assert.throws(() => resolveLine(prod(), null, q), (e) => e.status === 400); });
test('not enough stock, inactive product or suspended shop blocks checkout (409)', () => {
  for (const item of [{ product: prod(), qty: 6 }, { product: prod({ status: 'pending_review' }), qty: 1 }, { product: prod({ shop: shop('s1', 'suspended') }), qty: 1 }, { product: null, qty: 1 }])
    assert.throws(() => buildOrderPlan([item], OPTS), (e) => e.status === 409);
});
test('multi-vendor cart: one sub-order per shop, delivery fee per shop, totals add up', () => {
  const items = [{ product: prod({ _id: 'a', shop: shop('s1') }), qty: 2 }, { product: prod({ _id: 'b', price: 5000, shop: shop('s2'), category: { commissionRate: 0.2 } }), qty: 1 }, { product: prod({ _id: 'c', price: 3000, shop: shop('s1') }), qty: 1 }];
  const plan = buildOrderPlan(items, OPTS);
  assert.equal(plan.subs.length, 2); assert.equal(plan.deliveryFee, 300000);
  const s1 = plan.subs.find((s) => String(s.shop) === 's1'), s2 = plan.subs.find((s) => String(s.shop) === 's2');
  assert.equal(s1.subtotal, 23000); assert.equal(s1.commissionAmount, 2300); assert.equal(s2.subtotal, 5000); assert.equal(s2.commissionAmount, 1000); // category override 20%
  for (const s of plan.subs) assert.equal(s.commissionAmount + s.vendorEarnings, s.subtotal);
  assert.equal(plan.total, plan.subs.reduce((n, s) => n + s.subtotal, 0) + plan.deliveryFee);
});
test('delivery zone: area match beats state match, unknown place falls back to null', () => {
  const zones = [{ name: 'Rivers', states: ['Rivers'], areas: [], feeKobo: 150000 }, { name: 'Campus', states: ['Rivers'], areas: ['Choba'], feeKobo: 100000 }, { name: 'Lagos', states: ['Lagos'], feeKobo: 250000, active: false }];
  assert.equal(pickZone(zones, { state: 'rivers', area: ' choba ' }).name, 'Campus'); assert.equal(pickZone(zones, { state: 'Rivers', area: 'Rumuola' }).name, 'Rivers');
  assert.equal(pickZone(zones, { state: 'Lagos', area: 'Ikeja' }), null); assert.equal(pickZone(zones, { state: 'Abuja', area: 'Wuse' }), null);
});
test('moderation: sensitive edits on a live product need review, stock/sku edits do not', () => {
  const live = { status: 'active', title: 'A', description: 'd', images: ['u1'], price: 100, category: 'c1', variants: [{ label: 'M', price: 200 }] };
  assert.equal(needsReview(live, { stock: 3 }), false); assert.equal(needsReview(live, { sku: 'X' }), false); assert.equal(needsReview(live, { price: 100 }), false);
  assert.equal(needsReview(live, { price: 90 }), true); assert.equal(needsReview(live, { images: ['u1', 'u2'] }), true); assert.equal(needsReview(live, { title: 'B' }), true);
  assert.equal(needsReview(live, { variants: [{ label: 'M', price: 250 }] }), true); assert.equal(needsReview(live, { variants: [{ label: 'M', price: 200, stock: 9 }] }), false);
  assert.equal(needsReview({ ...live, status: 'rejected' }, { stock: 1 }), true); assert.equal(needsReview({ ...live, status: 'pending_review' }, { price: 1 }), false);
});
