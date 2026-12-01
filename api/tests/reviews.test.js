const test = require('node:test'), assert = require('node:assert/strict');
const r = require('../src/services/ratings');
test('reviews are allowed only after delivery', () => {
  for (const s of ['delivered', 'completed']) assert.ok(r.canReview(s), s);
  for (const s of ['pending_payment', 'paid', 'vendor_confirmed', 'ready_for_pickup', 'picked_up', 'out_for_delivery', 'cancelled', 'refunded', 'returned']) assert.ok(!r.canReview(s), s);
});
test('rating must be a whole number from 1 to 5', () => {
  for (const x of [1, 2, 3, 4, 5]) assert.ok(r.validRating(x));
  for (const x of [0, 6, 3.5, '4', NaN, null, undefined]) assert.ok(!r.validRating(x), String(x));
});
test('summary: average rounded to 1 decimal, count, and empty case', () => {
  assert.deepEqual(r.summarize([]), { avg: 0, count: 0 });
  assert.deepEqual(r.summarize([5]), { avg: 5, count: 1 });
  assert.deepEqual(r.summarize([5, 4, 4]), { avg: 4.3, count: 3 });
  assert.deepEqual(r.summarize([1, 2]), { avg: 1.5, count: 2 });
});
test('public reviewer names are masked', () => {
  assert.equal(r.maskName('Ada Okafor'), 'Ada O.'); assert.equal(r.maskName('  ada   Eze Obi '), 'ada O.');
  assert.equal(r.maskName('Emeka'), 'Emeka'); assert.equal(r.maskName(''), 'Customer'); assert.equal(r.maskName(undefined), 'Customer');
});
