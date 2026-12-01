// Payment confirmation logic, free of DB/HTTP so it can be tested. `store` is an adapter (see paymentStore.js).
const crypto = require('crypto');
function verifySignature(rawBody, signature, secret) {
  if (!secret || !signature) return false;
  const expected = Buffer.from(crypto.createHmac('sha512', secret).update(rawBody).digest('hex')), got = Buffer.from(String(signature));
  return expected.length === got.length && crypto.timingSafeEqual(expected, got);
}
// Idempotency comes from the atomic "paid:false -> paid:true" flip, not from event bookkeeping, so a crash midway is repaired by the next retry.
function createProcessor(store, { onPaid } = {}) {
  return {
    async processCharge({ eventId, reference, amount, raw }) {
      await store.recordEvent(reference, eventId, raw); // audit trail only
      const order = await store.markOrderPaid(reference, amount);
      if (order) {
        await store.markSubOrdersPaid(order); await store.setPaymentStatus(reference, 'success');
        if (onPaid) await onPaid(order);
        return { result: 'paid', order };
      }
      const existing = await store.findOrder(reference);
      if (!existing) return { result: 'unknown_reference' };
      if (existing.paid) { await store.markSubOrdersPaid(existing); return { result: 'already_paid' }; }
      if (existing.status === 'cancelled') { await store.setPaymentStatus(reference, 'paid_after_cancel'); return { result: 'paid_after_cancel' }; } // money received for an expired order: needs a refund
      await store.setPaymentStatus(reference, 'amount_mismatch');
      return { result: 'amount_mismatch' };
    },
  };
}
module.exports = { verifySignature, createProcessor };
