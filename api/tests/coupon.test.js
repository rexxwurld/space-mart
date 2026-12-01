const test = require('node:test'), assert = require('node:assert/strict');
const { computeDiscount, allocate, couponLines, MIN_CHARGE } = require('../src/services/couponRules'); const { resolveLine } = require('../src/services/pricing');
const NOW = new Date('2026-12-01T12:00:00Z'), L = (shopId, lineTotal, categoryId = 'c1', parentCategoryId = null) => ({ shopId, categoryId, parentCategoryId, lineTotal });
const base = { active: true, type: 'percent', value: 10, usedCount: 0, perBuyerLimit: 1 };
const calc = (c, lines, o = {}) => computeDiscount({ ...base, ...c }, lines, { now: NOW, deliveryFee: 150000, ...o });
const fails = (c, lines, status, o) => assert.throws(() => calc(c, lines, o), (e) => e.status === status);
test('percent discount is on items only and rounds down; fixed is a fixed amount', () => {
  assert.equal(calc({}, [L('s1', 100000)]).discount, 10000); assert.equal(calc({ value: 15 }, [L('s1', 33333)], { deliveryFee: 0 }).discount, 4999); // 4999.95 rounds down
  assert.equal(calc({ type: 'fixed', value: 50000 }, [L('s1', 200000)]).discount, 50000);
});
test('percent respects maxDiscount; fixed never exceeds the eligible items', () => {
  assert.equal(calc({ value: 50, maxDiscount: 20000 }, [L('s1', 200000)]).discount, 20000);
  assert.equal(calc({ type: 'fixed', value: 500000 }, [L('s1', 120000)]).discount, 120000);
});
test('shop and category scopes only discount matching lines (sub-categories count)', () => {
  assert.equal(calc({ shop: 's2' }, [L('s1', 100000), L('s2', 50000)]).discount, 5000);
  assert.equal(calc({ category: 'cat' }, [L('s1', 100000, 'x'), L('s1', 40000, 'leaf', 'cat')]).discount, 4000);
  fails({ shop: 's9' }, [L('s1', 100000)], 400);
});
test('minimum order is checked on the whole items total', () => { fails({ minOrder: 200000 }, [L('s1', 100000)], 400); assert.ok(calc({ minOrder: 100000 }, [L('s1', 100000)]).discount > 0); });
test('inactive, not started, expired, used up, already used by this buyer', () => {
  const l = [L('s1', 100000)];
  fails({ active: false }, l, 400); fails({ startsAt: '2026-12-02' }, l, 400); fails({ expiresAt: '2026-11-30' }, l, 400);
  fails({ usageLimit: 5, usedCount: 5 }, l, 409); fails({}, l, 409, { buyerUses: 1 }); assert.ok(calc({ perBuyerLimit: 3 }, l, { buyerUses: 2 }).discount > 0);
  assert.throws(() => computeDiscount(null, l, { now: NOW }), (e) => e.status === 400); // unknown code
});
test('the buyer always pays at least the minimum charge', () => {
  const r = calc({ type: 'fixed', value: 999999 }, [L('s1', 100000)], { deliveryFee: 0 }); assert.equal(r.discount, 100000 - MIN_CHARGE);
  fails({ type: 'fixed', value: 5000 }, [L('s1', 8000)], 400, { deliveryFee: 0 }); // order already below the minimum charge
});
test('discount shares across sub-orders add up exactly', () => {
  for (const [d, subs] of [[10000, [60000, 40000]], [1, [1, 1, 1]], [999, [333, 333, 334]], [7, [5, 0, 3]], [0, [100]]]) { const s = allocate(d, subs); assert.equal(s.reduce((n, x) => n + x, 0), d, `${d} over ${subs}`); assert.ok(s.every((x) => Number.isInteger(x) && x >= 0)); }
  assert.deepEqual(allocate(10000, [60000, 40000]), [6000, 4000]); assert.deepEqual(allocate(100, []), []);
});
test('lines are built from the DB-priced cart, variant prices included', () => {
  const p = { _id: 'p', price: 10000, stock: 9, variants: [{ _id: 'v1', label: 'XL', price: 12000, stock: 5 }], shop: { _id: 's1' }, category: { _id: 'c1', parent: 'top' } };
  assert.deepEqual(couponLines([{ product: p, variantId: 'v1', qty: 2 }], resolveLine), [{ shopId: 's1', categoryId: 'c1', parentCategoryId: 'top', lineTotal: 24000 }]);
});
