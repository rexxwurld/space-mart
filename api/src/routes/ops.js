// Operations: orders, delivery/logistics. admin_operations (and super_admin).
const router = require('express').Router(), { z } = require('zod');
const { Order, SubOrder } = require('../models/Order');
const { authenticate, guards } = require('../middleware/auth'); const { wrap, paginate, pageResult, str, audit, normalizePhone } = require('../utils/helpers'); const { httpError } = require('../utils/errors');
const Payout = require('../models/Payout'), Shop = require('../models/Shop'); const { planPayouts, canPayoutTransition, toCsv, naira } = require('../services/payouts'); const { notify } = require('../services/notify');
const Rider = require('../models/Rider'); const { canAssign, dispatchMessage } = require('../services/dispatch'); const { parseRange } = require('../services/reports'); const { whatsappLink } = require('../services/notify');
const { STATUSES, roleCan } = require('../utils/orderStatus'); const { transition } = require('../services/subOrders');
router.use(authenticate, guards.operations);
router.get('/orders', wrap(async (req, res) => {
  const pg = paginate(req), f = { ...(str(req.query.status) && { status: str(req.query.status) }) };
  const [items, total] = await Promise.all([Order.find(f).sort('-createdAt').skip(pg.skip).limit(pg.limit).populate('buyer', 'name'), Order.countDocuments(f)]);
  res.json(pageResult(items, total, pg));
}));
const view = (q) => q.populate('shop', 'name location').populate('order', 'orderNumber address deliveryZone');
router.get('/suborders', wrap(async (req, res) => {
  const pg = paginate(req), f = { status: { $ne: 'pending_payment' }, ...(str(req.query.status) && { status: str(req.query.status) }) };
  const [items, total] = await Promise.all([view(SubOrder.find(f).sort('-createdAt').skip(pg.skip).limit(pg.limit)), SubOrder.countDocuments(f)]);
  res.json(pageResult(items, total, pg));
}));
router.get('/suborders/:id', wrap(async (req, res) => { const so = await view(SubOrder.findById(req.params.id)); if (!so) throw httpError(404, 'Not found'); res.json(so); }));
router.patch('/suborders/:id/status', wrap(async (req, res) => {
  const { status, note } = z.object({ status: z.enum(STATUSES), note: z.string().max(300).optional() }).parse(req.body);
  if (!roleCan(req.user.role, status)) throw httpError(403, 'Not allowed to set that status');
  const so = await SubOrder.findById(req.params.id); if (!so) throw httpError(404, 'Not found');
  const out = await transition(so, status, { by: req.user.id, note }); audit(req.user.id, `suborder.${status}`, 'SubOrder', so.id, { note }, req.ip); res.json(out);
}));
router.post('/suborders/:id/notes', wrap(async (req, res) => {
  const { note } = z.object({ note: z.string().min(1).max(300) }).parse(req.body);
  const so = await SubOrder.findByIdAndUpdate(req.params.id, { $push: { trackingNotes: { note, by: req.user.id } } }, { new: true }); if (!so) throw httpError(404, 'Not found'); res.json(so);
}));
// ---- riders and dispatch ----
const riderBody = z.object({ name: z.string().trim().min(2).max(80), phone: z.string(), area: z.string().max(80).optional(), notes: z.string().max(300).optional(), active: z.boolean().optional() });
const cleanRider = (b) => { const phone = normalizePhone(b.phone); if (!phone) throw httpError(400, 'Invalid phone number'); return { ...b, phone }; };
router.get('/riders', wrap(async (req, res) => res.json(await Rider.find(req.query.all === 'true' ? {} : { active: true }).sort('name'))));
router.post('/riders', wrap(async (req, res) => res.status(201).json(await Rider.create(cleanRider(riderBody.parse(req.body))))));
router.put('/riders/:id', wrap(async (req, res) => { const r = await Rider.findByIdAndUpdate(req.params.id, cleanRider(riderBody.parse(req.body)), { new: true }); if (!r) throw httpError(404, 'Not found'); res.json(r); }));
router.delete('/riders/:id', wrap(async (req, res) => { const r = await Rider.findByIdAndUpdate(req.params.id, { active: false }, { new: true }); if (!r) throw httpError(404, 'Not found'); res.json(r); })); // deactivated, not deleted: past deliveries keep their rider
router.post('/suborders/:id/assign', wrap(async (req, res) => {
  const b = z.object({ riderId: z.string(), pickupNote: z.string().max(200).optional(), dropoffNote: z.string().max(200).optional() }).parse(req.body);
  const rider = await Rider.findOne({ _id: b.riderId, active: true }); if (!rider) throw httpError(404, 'Rider not found or inactive');
  const so = await SubOrder.findById(req.params.id); if (!so) throw httpError(404, 'Not found');
  if (!canAssign(so.status)) throw httpError(409, `Assign a rider once the order is ready for pickup (now: ${so.status.replace(/_/g, ' ')})`);
  const out = await SubOrder.findOneAndUpdate({ _id: so._id, status: so.status }, { $set: { delivery: { rider: rider._id, assignedAt: new Date(), assignedBy: req.user.id, pickupNote: b.pickupNote, dropoffNote: b.dropoffNote } },
    $push: { trackingNotes: { note: `Rider assigned: ${rider.name}`, by: req.user.id } } }, { new: true }); if (!out) throw httpError(409, 'Status changed meanwhile, please refresh');
  audit(req.user.id, 'suborder.assign_rider', 'SubOrder', so.id, { rider: String(rider._id) }, req.ip); res.json(out);
}));
// WhatsApp click-to-chat link to the assigned rider with pickup and drop-off details (visible to operations only).
router.get('/suborders/:id/dispatch-link', wrap(async (req, res) => {
  const so = await SubOrder.findById(req.params.id).populate('shop', 'name location').populate('order', 'orderNumber address').populate('delivery.rider', 'name phone');
  if (!so) throw httpError(404, 'Not found'); if (!so.delivery || !so.delivery.rider) throw httpError(409, 'No rider assigned yet');
  const text = dispatchMessage({ rider: so.delivery.rider, orderNumber: so.order.orderNumber, shop: so.shop, address: so.order.address, pickupNote: so.delivery.pickupNote, dropoffNote: so.delivery.dropoffNote });
  res.json({ link: whatsappLink(so.delivery.rider.phone, text), text });
}));
// ---- reports (CSV) ----
router.get('/reports/suborders.csv', wrap(async (req, res) => {
  const { start, end } = parseRange(str(req.query.from), str(req.query.to));
  const rows = await SubOrder.find({ createdAt: { $gte: start, $lte: end }, status: { $ne: 'pending_payment' } }).sort('createdAt').limit(10000).populate('shop', 'name').populate('order', 'orderNumber deliveryZone');
  res.type('text/csv').attachment(`suborders_${start.toISOString().slice(0, 10)}_${end.toISOString().slice(0, 10)}.csv`).send(toCsv(
    ['date', 'order_number', 'shop', 'zone', 'status', 'items_ngn', 'delivery_fee_ngn', 'commission_ngn', 'vendor_earnings_ngn', 'payout_status'],
    rows.map((s) => [s.createdAt.toISOString().slice(0, 10), s.order && s.order.orderNumber, s.shop && s.shop.name, s.order && s.order.deliveryZone, s.status, naira(s.subtotal), naira(s.deliveryFee), naira(s.commissionAmount), naira(s.vendorEarnings), s.payout ? 'in_payout' : ''])));
}));
// ---- vendor payouts ----
const claimable = { status: 'completed', payout: null }; // completed (buyer confirmed or auto-confirmed, no dispute) and not already in a payout
const loadPlan = async () => {
  const subs = await SubOrder.find(claimable).select('shop subtotal commissionAmount vendorEarnings');
  const shops = new Map((await Shop.find({ _id: { $in: [...new Set(subs.map((s) => String(s.shop)))] } }).select('vendor +payoutAccount')).map((s) => [String(s._id), s]));
  return planPayouts(subs, shops, { minNet: Number(process.env.MIN_PAYOUT_KOBO) || 0 });
};
router.get('/payouts/eligible', wrap(async (_req, res) => res.json(await loadPlan()))); // preview, changes nothing
router.post('/payouts/run', wrap(async (req, res) => {
  const { payouts, skipped } = await loadPlan(), created = [];
  for (const p of payouts) {
    const doc = await Payout.create({ shop: p.shop, vendor: p.vendor, account: p.account, createdBy: req.user.id, subOrders: [], gross: 0, commission: 0, net: 0 });
    // Claim atomically: a sub-order already claimed by a concurrent run no longer matches, so it can never be paid twice.
    await SubOrder.updateMany({ _id: { $in: p.subOrders }, ...claimable }, { $set: { payout: doc._id } });
    const mine = await SubOrder.find({ payout: doc._id }).select('subtotal commissionAmount vendorEarnings');
    if (!mine.length) { await Payout.deleteOne({ _id: doc._id }); continue; }
    doc.subOrders = mine.map((s) => s._id); doc.gross = mine.reduce((n, s) => n + s.subtotal, 0); doc.commission = mine.reduce((n, s) => n + s.commissionAmount, 0); doc.net = mine.reduce((n, s) => n + s.vendorEarnings, 0);
    await doc.save(); created.push(doc);
  }
  audit(req.user.id, 'payout.run', 'Payout', created.map((d) => d.id).join(',') || 'none', { created: created.length, skipped }, req.ip);
  res.status(201).json({ created, skipped });
}));
router.get('/payouts', wrap(async (req, res) => {
  const pg = paginate(req), f = str(req.query.status) ? { status: str(req.query.status) } : {};
  const [items, total] = await Promise.all([Payout.find(f).sort('-createdAt').skip(pg.skip).limit(pg.limit).populate('shop', 'name'), Payout.countDocuments(f)]); res.json(pageResult(items, total, pg));
}));
// Bank-transfer sheet for payouts waiting to be paid (default status=pending). Registered before /payouts/:id.
router.get('/payouts/export.csv', wrap(async (req, res) => {
  const rows = await Payout.find({ status: str(req.query.status) || 'pending' }).sort('createdAt').populate('shop', 'name');
  res.type('text/csv').attachment('payouts.csv').send(toCsv(['payout_id', 'shop', 'bank', 'account_name', 'account_number', 'amount_ngn', 'sub_orders', 'status'],
    rows.map((p) => [p.id, p.shop && p.shop.name, p.account.bankName, p.account.accountName, p.account.accountNumber, naira(p.net), p.subOrders.length, p.status])));
}));
router.get('/payouts/:id', wrap(async (req, res) => { const p = await Payout.findById(req.params.id).populate('shop', 'name').populate('subOrders', 'subtotal commissionAmount vendorEarnings deliveredAt'); if (!p) throw httpError(404, 'Not found'); res.json(p); }));
router.patch('/payouts/:id', wrap(async (req, res) => {
  const b = z.object({ status: z.enum(['processing', 'paid', 'cancelled']), reference: z.string().trim().min(3).max(100).optional(), note: z.string().max(300).optional() }).parse(req.body);
  if (b.status === 'paid' && !b.reference) throw httpError(400, 'Enter the transfer reference');
  const p = await Payout.findById(req.params.id); if (!p) throw httpError(404, 'Not found');
  if (!canPayoutTransition(p.status, b.status)) throw httpError(409, `Cannot change a ${p.status} payout to ${b.status}`);
  const set = { status: b.status, processedBy: req.user.id, ...(b.reference && { reference: b.reference }), ...(b.note && { note: b.note }), ...(b.status === 'paid' && { paidAt: new Date() }) };
  const out = await Payout.findOneAndUpdate({ _id: p._id, status: p.status }, set, { new: true }); if (!out) throw httpError(409, 'Payout changed meanwhile, please refresh');
  if (b.status === 'cancelled') await SubOrder.updateMany({ payout: p._id }, { $set: { payout: null } }); // sub-orders become eligible again
  if (b.status === 'paid') notify(out.vendor, 'payout_sent', { amount: naira(out.net), reference: out.reference });
  audit(req.user.id, `payout.${b.status}`, 'Payout', p.id, { reference: b.reference, net: out.net }, req.ip); res.json(out);
}));
module.exports = router;
