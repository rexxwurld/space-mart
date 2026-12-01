const test = require('node:test'), assert = require('node:assert/strict');
const { evaluate, rate, pipeline, DEFAULTS } = require('../src/services/performance');
const good = { avg: 4.6, count: 20 };
test('healthy vendor has no flags', () => assert.deepEqual(evaluate({ orders: 50, declined: 2, problems: 3 }, good).flags, []));
test('flags: high decline rate, high dispute rate, low rating', () => {
  assert.deepEqual(evaluate({ orders: 20, declined: 5, problems: 0 }, good).flags, ['high_decline_rate']);
  assert.deepEqual(evaluate({ orders: 20, declined: 0, problems: 4 }, good).flags, ['high_dispute_rate']);
  assert.deepEqual(evaluate({ orders: 20, declined: 0, problems: 0 }, { avg: 3.2, count: 8 }).flags, ['low_rating']);
  assert.equal(evaluate({ orders: 20, declined: 10, problems: 10 }, { avg: 2, count: 9 }).flags.length, 3);
});
test('thresholds are strict: exactly at the limit is not flagged', () => {
  assert.deepEqual(evaluate({ orders: 20, declined: 4, problems: 3 }, { avg: 3.5, count: 10 }).flags, []); // 20%, 15%, 3.5
});
test('small samples are never flagged', () => {
  assert.deepEqual(evaluate({ orders: 5, declined: 5, problems: 5 }, { avg: 1, count: 2 }).flags, []);
  assert.deepEqual(evaluate({ orders: 9, declined: 9, problems: 0 }).flags, []); assert.equal(DEFAULTS.minOrders, 10);
});
test('rates are rounded and safe with zero orders', () => { assert.equal(rate(1, 3), 0.333); assert.equal(rate(0, 0), 0); assert.deepEqual(evaluate({ orders: 0, declined: 0, problems: 0 }), { orders: 0, declineRate: 0, problemRate: 0, rating: { avg: 0, count: 0 }, flags: [] }); });
test('pipeline: window filter, paid-only, grouped per shop', () => {
  const since = new Date('2026-09-01'), p = pipeline(since);
  assert.deepEqual(p[0], { $match: { createdAt: { $gte: since } } }); assert.ok(JSON.stringify(p[1]).includes('"paid"'));
  const g = p[2].$group; assert.equal(g._id, '$shop'); assert.deepEqual(Object.keys(g).sort(), ['_id', 'declined', 'orders', 'problems']);
  assert.ok(JSON.stringify(g.declined).includes('vendor_declined')); for (const s of ['disputed', 'return_requested', 'returned']) assert.ok(JSON.stringify(g.problems).includes(s), s);
});
