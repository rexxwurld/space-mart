// Background jobs. Run in-process (ENABLE_JOBS=true) or from a cron: `npm run jobs`.
const { Order, SubOrder } = require('../models/Order'); const cfg = require('../config'); const log = require('../utils/logger');
const { cancelUnpaidOrder } = require('./orderLifecycle'); const { transition } = require('./subOrders'); const pay = require('./payments');
// Unpaid orders past their window: re-check with Paystack first (the webhook may just be late), then cancel and release stock.
async function expireUnpaidOrders(now = new Date()) {
  let cancelled = 0;
  for (const o of await Order.find({ paid: false, status: 'pending_payment', paymentExpiresAt: { $lte: now } }).limit(100)) {
    try {
      const d = await pay.verify(o.paymentRef).catch((e) => { if (e.status === 502) throw e; return null; });
      if (d && d.status === 'success') { await pay.processor.processCharge({ eventId: `expiry-verify:${d.id}`, reference: o.paymentRef, amount: d.amount, raw: d }); continue; }
      if (await cancelUnpaidOrder(o._id, 'Payment window expired')) cancelled++;
    } catch (e) { log.warn('expiry check skipped, will retry', { order: o.orderNumber, err: e.message }); }
  }
  return cancelled;
}
// Delivered with no dispute inside the window -> completed (payout becomes eligible).
async function autoConfirmDelivered(now = new Date()) {
  let done = 0;
  for (const so of await SubOrder.find({ status: 'delivered', autoConfirmAt: { $lte: now } }).limit(200)) {
    try { await transition(so, 'completed', { note: 'Auto-confirmed after delivery window' }); done++; } catch (e) { log.warn('auto-confirm skipped', { id: String(so._id), err: e.message }); }
  }
  return done;
}
const runAll = async () => ({ expired: await expireUnpaidOrders(), autoConfirmed: await autoConfirmDelivered() });
function startJobs(everyMs = 5 * 60 * 1000) {
  if (!cfg.enableJobs) return;
  setInterval(() => runAll().then((r) => (r.expired || r.autoConfirmed) && log.info('jobs ran', r)).catch((e) => log.error('jobs failed', { err: e.message })), everyMs).unref();
}
module.exports = { expireUnpaidOrders, autoConfirmDelivered, runAll, startJobs };
