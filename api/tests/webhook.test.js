const test = require('node:test'), assert = require('node:assert/strict'), crypto = require('crypto');
const { verifySignature, createProcessor } = require('../src/services/paymentProcessor');
// In-memory store. markOrderPaid checks-and-sets in one synchronous step, like the atomic Mongo update.
function fakeStore(order = { paymentRef: 'R1', total: 500000, paid: false, status: 'pending_payment' }) {
  const s = { order, subPaid: 0, events: [], payStatus: null, failSubOnce: false,
    async recordEvent(ref, id) { s.events.push(id); },
    async markOrderPaid(ref, amount) { const o = s.order; if (o && o.paymentRef === ref && !o.paid && o.status === 'pending_payment' && o.total === amount) { o.paid = true; o.status = 'paid'; return o; } return null; },
    async findOrder(ref) { return s.order && s.order.paymentRef === ref ? s.order : null; },
    async markSubOrdersPaid() { if (s.failSubOnce) { s.failSubOnce = false; throw new Error('db down'); } s.subPaid++; },
    async setPaymentStatus(ref, st) { s.payStatus = st; } };
  return s;
}
const setup = (o) => { const store = fakeStore(o), paid = []; return { store, paid, p: createProcessor(store, { onPaid: async (x) => paid.push(x) }) }; };
const ev = (extra = {}) => ({ eventId: 'charge.success:1', reference: 'R1', amount: 500000, raw: {}, ...extra });

test('signature: valid accepted; wrong, missing, tampered body and missing secret rejected', () => {
  const body = Buffer.from('{"event":"charge.success"}'), sig = crypto.createHmac('sha512', 'sk').update(body).digest('hex');
  assert.equal(verifySignature(body, sig, 'sk'), true); assert.equal(verifySignature(body, 'abc', 'sk'), false); assert.equal(verifySignature(body, undefined, 'sk'), false);
  assert.equal(verifySignature(Buffer.from('{"event":"charge.success","x":1}'), sig, 'sk'), false); assert.equal(verifySignature(body, sig, undefined), false);
});
test('first charge.success marks the order paid, once', async () => {
  const { p, store, paid } = setup(); const r = await p.processCharge(ev());
  assert.equal(r.result, 'paid'); assert.equal(store.order.paid, true); assert.equal(store.payStatus, 'success'); assert.equal(paid.length, 1);
});
test('replaying the same webhook changes nothing and does not notify again', async () => {
  const { p, paid } = setup(); await p.processCharge(ev()); const again = await p.processCharge(ev());
  assert.equal(again.result, 'already_paid'); assert.equal(paid.length, 1);
});
test('webhook plus browser verify (different event ids) still pays once', async () => {
  const { p, paid } = setup(); const rs = [await p.processCharge(ev()), await p.processCharge(ev({ eventId: 'verify:1' }))];
  assert.deepEqual(rs.map((r) => r.result), ['paid', 'already_paid']); assert.equal(paid.length, 1);
});
test('five simultaneous deliveries: exactly one wins', async () => {
  const { p, paid } = setup(); const rs = await Promise.all(Array.from({ length: 5 }, () => p.processCharge(ev())));
  assert.equal(rs.filter((r) => r.result === 'paid').length, 1); assert.equal(paid.length, 1);
});
test('wrong amount is not accepted; the right amount later is', async () => {
  const { p, store } = setup(); assert.equal((await p.processCharge(ev({ amount: 100 }))).result, 'amount_mismatch');
  assert.equal(store.order.paid, false); assert.equal(store.payStatus, 'amount_mismatch');
  assert.equal((await p.processCharge(ev({ eventId: 'charge.success:2' }))).result, 'paid');
});
test('unknown reference is ignored safely', async () => { const { p } = setup(); assert.equal((await p.processCharge(ev({ reference: 'NOPE' }))).result, 'unknown_reference'); });
test('payment for an already-cancelled order is flagged for refund, not marked paid', async () => {
  const { p, store, paid } = setup({ paymentRef: 'R1', total: 500000, paid: false, status: 'cancelled' });
  assert.equal((await p.processCharge(ev())).result, 'paid_after_cancel'); assert.equal(store.order.paid, false); assert.equal(store.payStatus, 'paid_after_cancel'); assert.equal(paid.length, 0);
});
test('a crash after the order flip is repaired by the retry (sub-orders get marked)', async () => {
  const { p, store } = setup(); store.failSubOnce = true;
  await assert.rejects(() => p.processCharge(ev()), /db down/); assert.equal(store.order.paid, true); assert.equal(store.subPaid, 0);
  assert.equal((await p.processCharge(ev())).result, 'already_paid'); assert.equal(store.subPaid, 1);
});
