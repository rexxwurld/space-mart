const router = require('express').Router(), { z } = require('zod');
const Cart = require('../models/Cart'), Payment = require('../models/Payment'); const { Order, SubOrder } = require('../models/Order');
const cfg = require('../config'); const pay = require('../services/payments'); const stock = require('../services/stock'); const settings = require('../services/settings');
const { buildOrderPlan } = require('../services/pricing'); const { cancelUnpaidOrder } = require('../services/orderLifecycle'); const { transition } = require('../services/subOrders');
const Address = require('../models/Address'), Dispute = require('../models/Dispute'); const coupons = require('../services/coupons'); const { allocate } = require('../services/couponRules'); const { OPENABLE } = require('../services/disputes'); const { notify } = require('../services/notify');
const { authenticate } = require('../middleware/auth'); const { wrap, normalizePhone, rand } = require('../utils/helpers'); const { httpError } = require('../utils/errors'); const { roleCan } = require('../utils/orderStatus');
router.use(authenticate);
const addr = z.object({ street: z.string().min(3), area: z.string().min(2), lga: z.string().optional(), state: z.string().min(2), landmark: z.string().optional(), phone: z.string() });

const savedAddress = async (user, id) => { // checkout may use a saved address instead of a typed one
  const s = await Address.findOne({ _id: id, user }); if (!s) throw httpError(404, 'Saved address not found');
  return { street: s.street, area: s.area, lga: s.lga, state: s.state, landmark: s.landmark, phone: s.phone };
};
router.post('/checkout', wrap(async (req, res) => {
  const a = req.body.addressId ? await savedAddress(req.user.id, req.body.addressId) : addr.parse(req.body.address), phone = normalizePhone(a.phone); if (!phone) throw httpError(400, 'Invalid phone number');
  if (!cfg.paystackSecret) throw httpError(503, 'Payments not configured');
  const cart = await Cart.findOne({ user: req.user.id }).populate({ path: 'items.product', populate: [{ path: 'category' }, { path: 'shop' }] });
  if (!cart || !cart.items.length) throw httpError(400, 'Cart is empty');
  const { zone, fee } = await settings.deliveryFor(a);
  const plan = buildOrderPlan(cart.items, { globalRate: await settings.globalCommission(), feePerShop: fee }); // all money computed here, from DB data
  let coupon = null, discount = 0; // optional coupon: validated against the DB cart; the client never sends an amount
  if (req.body.couponCode) ({ coupon, discount } = await coupons.evaluate(req.body.couponCode, req.user.id, cart.items, plan));
  const total = plan.total - discount, shares = allocate(discount, plan.subs.map((s) => s.subtotal));
  const lines = plan.subs.flatMap((s) => s.items);
  const reserved = await stock.reserve(lines); // atomic; undone on failure
  let order, subsSaved = false;
  try {
    const ref = 'SM' + Date.now().toString(36).toUpperCase() + rand(3).toUpperCase();
    order = await Order.create({ buyer: req.user.id, orderNumber: ref, address: { ...a, phone }, deliveryZone: zone, itemsTotal: plan.itemsTotal, deliveryFee: plan.deliveryFee,
      discount, couponCode: coupon && coupon.code, total, paymentRef: ref, paymentExpiresAt: new Date(Date.now() + cfg.paymentTimeoutMin * 60000) });
    await SubOrder.insertMany(plan.subs.map((s, i) => ({ order: order._id, ...s, discount: shares[i], history: [{ status: 'pending_payment' }] }))); subsSaved = true;
    await Payment.create({ order: order._id, reference: ref, amount: total });
    if (coupon) await coupons.redeem(coupon, req.user.id, order._id, discount); // atomic usage-limit check; a failure cancels the order below and frees the stock
    const init = await pay.initialize({ email: req.user.email || `${req.user.phone}@spacemart.ng`, amount: total, reference: ref, callback_url: `${cfg.frontendUrl}/orders/${ref}`, metadata: { orderId: String(order._id) } });
    await Cart.deleteOne({ user: req.user.id });
    res.status(201).json({ orderNumber: ref, total, discount, authorizationUrl: init.authorization_url });
  } catch (e) {
    if (order && subsSaved) await cancelUnpaidOrder(order._id, 'Checkout failed'); // releases stock via the sub-orders
    else { if (order) await Order.deleteOne({ _id: order._id }); await stock.release(reserved); }
    throw e;
  }
}));

// The buyer lands here after Paystack. We confirm with Paystack directly instead of trusting the browser.
router.get('/verify/:ref', wrap(async (req, res) => {
  const o = await Order.findOne({ paymentRef: req.params.ref, buyer: req.user.id }); if (!o) throw httpError(404, 'Not found');
  if (!o.paid) { const d = await pay.verify(o.paymentRef); if (d.status === 'success') await pay.processor.processCharge({ eventId: `verify:${d.id}`, reference: o.paymentRef, amount: d.amount, raw: d }); }
  res.json({ paid: (await Order.findById(o.id)).paid });
}));
router.get('/', wrap(async (req, res) => res.json(await Order.find({ buyer: req.user.id, status: { $ne: 'cancelled' } }).sort('-createdAt').limit(50))));
router.get('/:ref', wrap(async (req, res) => {
  const o = await Order.findOne({ orderNumber: req.params.ref, buyer: req.user.id }); if (!o) throw httpError(404, 'Not found');
  res.json({ order: o, subOrders: await SubOrder.find({ order: o._id }).populate('shop', 'name slug').select('-commissionAmount -vendorEarnings -payout -delivery -history.by -trackingNotes.by') });
}));
router.post('/suborders/:id/confirm-receipt', wrap(async (req, res) => {
  const so = await SubOrder.findById(req.params.id).populate('order', 'buyer');
  if (!so || String(so.order.buyer) !== req.user.id) throw httpError(404, 'Not found');
  if (!roleCan('buyer', 'completed')) throw httpError(403, 'Not allowed');
  res.json(await transition(so, 'completed', { by: req.user.id, note: 'Buyer confirmed receipt' })); // payout becomes eligible (Phase 3)
}));
// Buyer asks for a return, or opens a dispute, on a delivered sub-order. This freezes the auto-confirm timer (see utils/orderStatus).
router.post('/suborders/:id/dispute', wrap(async (req, res) => {
  const b = z.object({ type: z.enum(['return', 'dispute']), reason: z.string().trim().min(10).max(500) }).parse(req.body);
  const so = await SubOrder.findById(req.params.id).populate('order', 'buyer orderNumber'); if (!so || String(so.order.buyer) !== req.user.id) throw httpError(404, 'Not found');
  if (so.status !== 'delivered') throw httpError(409, 'You can only raise this on a delivered order. If it has not arrived, contact support.');
  const to = OPENABLE[b.type]; if (!roleCan('buyer', to)) throw httpError(403, 'Not allowed');
  await transition(so, to, { by: req.user.id, note: b.reason }); // atomic; a second request fails here with 409
  const d = await Dispute.create({ subOrder: so._id, order: so.order._id, buyer: req.user.id, shop: so.shop, type: b.type, reason: b.reason });
  notify(req.user.id, 'dispute_opened', { type: b.type, orderNumber: so.order.orderNumber });
  res.status(201).json(d);
}));
module.exports = router;
