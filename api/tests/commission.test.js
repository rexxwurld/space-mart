const test = require('node:test'), assert = require('node:assert/strict');
const c = require('../src/services/commission'); const { bucketEarnings } = require('../src/services/earnings');
test('category rate overrides the global rate, including an explicit 0', () => {
  assert.equal(c.rateFor(0.15, 0.1), 0.15); assert.equal(c.rateFor(null, 0.1), 0.1); assert.equal(c.rateFor(undefined, 0.1), 0.1); assert.equal(c.rateFor(0, 0.1), 0);
});
test('commission is an integer number of kobo', () => {
  assert.equal(c.commissionOn(100000, 0.1), 10000); assert.equal(c.commissionOn(333, 0.1), 33); assert.equal(c.commissionOn(0, 0.1), 0);
  assert.ok(Number.isInteger(c.commissionOn(12345, 0.0725)));
});
test('invalid rates are rejected', () => { for (const r of [-0.1, 1.5, NaN, '0.1']) assert.throws(() => c.commissionOn(1000, r)); });
test('split: gross = commission + vendor earnings, mixed category rates', () => {
  const s = c.splitLines([{ lineTotal: 100000, categoryRate: null }, { lineTotal: 50000, categoryRate: 0.2 }], 0.1);
  assert.deepEqual(s, { subtotal: 150000, commission: 20000, vendorEarnings: 130000 });
});
test('invariant holds for many random lines', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 300; i++) {
    const lines = Array.from({ length: 1 + Math.floor(rnd() * 5) }, () => ({ lineTotal: Math.floor(rnd() * 5e6), categoryRate: rnd() > 0.5 ? Math.round(rnd() * 30) / 100 : null }));
    const s = c.splitLines(lines, 0.1);
    assert.ok(Number.isInteger(s.commission) && Number.isInteger(s.vendorEarnings)); assert.equal(s.commission + s.vendorEarnings, s.subtotal); assert.ok(s.vendorEarnings >= 0);
  }
});
test('payout totals add up across sub-orders', () => {
  const t = c.sumPayout([{ subtotal: 100000, commissionAmount: 10000, vendorEarnings: 90000 }, { subtotal: 50000, commissionAmount: 5000, vendorEarnings: 45000 }]);
  assert.deepEqual(t, { gross: 150000, commission: 15000, net: 135000 }); assert.equal(t.gross - t.commission, t.net);
});
test('earnings summary: completed is available, in-flight is pending, cancelled/refunded are excluded', () => {
  const row = (_id, n) => ({ _id, subtotal: n * 1000, commission: n * 100, earnings: n * 900, count: n });
  const b = bucketEarnings([row('completed', 3), row('delivered', 2), row('paid', 1), row('refunded', 5), row('cancelled', 4), row('vendor_declined', 1)]);
  assert.deepEqual(b.available, { gross: 3000, commission: 300, net: 2700, count: 3 }); assert.deepEqual(b.pending, { gross: 3000, commission: 300, net: 2700, count: 3 });
});
