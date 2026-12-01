const router = require('express').Router(), { z } = require('zod');
const User = require('../models/User'), Shop = require('../models/Shop'), Product = require('../models/Product'), Category = require('../models/Category'), VendorApplication = require('../models/VendorApplication');
const DeliveryZone = require('../models/DeliveryZone'), AuditLog = require('../models/AuditLog'); const { Order, SubOrder } = require('../models/Order');
const { authenticate, guards } = require('../middleware/auth'); const { wrap, slugify, rand, paginate, pageResult, str, audit, normalizePhone } = require('../utils/helpers'); const { httpError } = require('../utils/errors');
const Dispute = require('../models/Dispute'); const perf = require('../services/performance'); const { resolutionPath } = require('../services/disputes'); const { transition } = require('../services/subOrders');
const { notify } = require('../services/notify'); const settings = require('../services/settings'); const { ROLES } = require('../models/User');
router.use(authenticate);
const { moderation, anyAdmin, superOnly, operations } = guards;
const list = (Model, filter, pg, sort, populate = []) => Promise.all([populate.reduce((q, p) => q.populate(...p), Model.find(filter).sort(sort).skip(pg.skip).limit(pg.limit)), Model.countDocuments(filter)]);

// ---- vendor applications (moderator) ----
router.get('/applications', moderation, wrap(async (req, res) => {
  const pg = paginate(req), f = str(req.query.status) ? { status: str(req.query.status) } : {};
  const [items, total] = await list(VendorApplication, f, pg, '-createdAt', [['user', 'name phone email'], ['categories', 'name']]);
  res.json(pageResult(items, total, pg));
}));
router.get('/applications/:id', moderation, wrap(async (req, res) => {
  const a = await VendorApplication.findById(req.params.id).populate('user', 'name phone email').populate('categories', 'name'); if (!a) throw httpError(404, 'Not found'); res.json(a);
}));
router.post('/applications/:id/decision', moderation, wrap(async (req, res) => {
  const b = z.object({ decision: z.enum(['approve', 'reject', 'needs_info']), notes: z.string().max(500).optional() }).parse(req.body);
  if (b.decision !== 'approve' && !b.notes) throw httpError(400, 'Please add a note for the applicant');
  const a = await VendorApplication.findById(req.params.id); if (!a) throw httpError(404, 'Not found');
  if (!['pending', 'needs_info'].includes(a.status)) throw httpError(409, 'Already decided');
  const applicant = await User.findById(a.user); if (!applicant) throw httpError(409, 'Applicant no longer exists');
  let shop = null;
  if (b.decision === 'approve') {
    if (applicant.role !== 'buyer') throw httpError(409, 'Applicant is no longer a buyer account');
    // Steps are ordered and compensated (no multi-document transaction needed, so it also works on a standalone MongoDB).
    shop = await Shop.create({ vendor: a.user, application: a.id, name: a.businessName, description: a.description, location: a.location, categories: a.categories, slug: `${slugify(a.businessName)}-${rand(4)}` });
    try { applicant.role = 'vendor'; await applicant.save(); Object.assign(a, { status: 'approved', reviewer: req.user.id, reviewNotes: b.notes, reviewedAt: new Date() }); await a.save(); }
    catch (e) { await Shop.deleteOne({ _id: shop._id }); await User.updateOne({ _id: a.user }, { role: 'buyer' }); throw e; }
  } else { Object.assign(a, { status: b.decision === 'reject' ? 'rejected' : 'needs_info', reviewer: req.user.id, reviewNotes: b.notes, reviewedAt: new Date() }); await a.save(); }
  notify(a.user, { approve: 'application_approved', reject: 'application_rejected', needs_info: 'application_needs_info' }[b.decision], { notes: b.notes });
  audit(req.user.id, `application.${b.decision}`, 'VendorApplication', a.id, { notes: b.notes }, req.ip); res.json({ application: a, shop });
}));

// ---- shops & products (moderator) ----
router.get('/shops', moderation, wrap(async (req, res) => { const pg = paginate(req), f = str(req.query.status) ? { status: str(req.query.status) } : {}; const [items, total] = await list(Shop, f, pg, '-createdAt', [['vendor', 'name phone']]); res.json(pageResult(items, total, pg)); }));
router.patch('/shops/:id/status', moderation, wrap(async (req, res) => {
  const { status } = z.object({ status: z.enum(['active', 'suspended']) }).parse(req.body);
  const s = await Shop.findByIdAndUpdate(req.params.id, { status }, { new: true }); if (!s) throw httpError(404, 'Not found');
  audit(req.user.id, `shop.${status}`, 'Shop', s.id, {}, req.ip); res.json(s);
}));
router.get('/products', moderation, wrap(async (req, res) => {
  const pg = paginate(req), f = { status: str(req.query.status) || 'pending_review' }; const [items, total] = await list(Product, f, pg, 'createdAt', [['shop', 'name'], ['category', 'name']]); res.json(pageResult(items, total, pg));
}));
router.post('/products/:id/decision', moderation, wrap(async (req, res) => {
  const b = z.object({ decision: z.enum(['approve', 'reject']), reason: z.string().max(300).optional() }).parse(req.body);
  if (b.decision === 'reject' && !b.reason) throw httpError(400, 'Please give a reason');
  const p = await Product.findOneAndUpdate({ _id: req.params.id, status: 'pending_review' }, b.decision === 'approve' ? { status: 'active', rejectionReason: null } : { status: 'rejected', rejectionReason: b.reason }, { new: true }).populate('shop', 'vendor');
  if (!p) throw httpError(409, 'Product not found or not awaiting review');
  notify(p.shop.vendor, `product_${b.decision === 'approve' ? 'approved' : 'rejected'}`, { title: p.title, reason: b.reason });
  audit(req.user.id, `product.${b.decision}`, 'Product', p.id, { reason: b.reason }, req.ip); res.json(p);
}));

// ---- categories ----
router.get('/categories', anyAdmin, wrap(async (_q, res) => res.json(await Category.find().sort('name'))));
router.post('/categories', moderation, wrap(async (req, res) => { // moderators cannot set commission
  const b = z.object({ name: z.string().min(2).max(60), parent: z.string().nullable().optional() }).parse(req.body);
  const c = await Category.create({ ...b, slug: slugify(b.name) }); audit(req.user.id, 'category.create', 'Category', c.id, { name: b.name }, req.ip); res.status(201).json(c);
}));
router.put('/categories/:id', superOnly, wrap(async (req, res) => { // commission override: super_admin only
  const b = z.object({ commissionRate: z.number().min(0).max(1).nullable() }).parse(req.body);
  const c = await Category.findByIdAndUpdate(req.params.id, b, { new: true }); if (!c) throw httpError(404, 'Not found');
  audit(req.user.id, 'category.commission', 'Category', c.id, b, req.ip); res.json(c);
}));

// ---- settings: commission (super_admin) and delivery zones (operations) ----
router.get('/settings', anyAdmin, wrap(async (_q, res) => res.json({ commissionRate: await settings.globalCommission(), deliveryZones: await DeliveryZone.find().sort('name') })));
router.put('/settings/commission', superOnly, wrap(async (req, res) => {
  const { rate } = z.object({ rate: z.number().min(0).max(1) }).parse(req.body); await settings.setGlobalCommission(rate);
  audit(req.user.id, 'settings.commission', 'Setting', 'commission', { rate }, req.ip); res.json({ commissionRate: rate });
}));
const zone = z.object({ name: z.string().min(2), states: z.array(z.string()).default([]), areas: z.array(z.string()).default([]), feeKobo: z.number().int().min(0), active: z.boolean().default(true) });
router.post('/delivery-zones', operations, wrap(async (req, res) => { const z1 = await DeliveryZone.create(zone.parse(req.body)); audit(req.user.id, 'zone.create', 'DeliveryZone', z1.id, {}, req.ip); res.status(201).json(z1); }));
router.put('/delivery-zones/:id', operations, wrap(async (req, res) => { const z1 = await DeliveryZone.findByIdAndUpdate(req.params.id, zone.partial().parse(req.body), { new: true }); if (!z1) throw httpError(404, 'Not found'); audit(req.user.id, 'zone.update', 'DeliveryZone', z1.id, {}, req.ip); res.json(z1); }));
router.delete('/delivery-zones/:id', operations, wrap(async (req, res) => { await DeliveryZone.deleteOne({ _id: req.params.id }); audit(req.user.id, 'zone.delete', 'DeliveryZone', req.params.id, {}, req.ip); res.json({ ok: true }); }));

// ---- users & roles, audit log (super_admin) ----
router.get('/users', superOnly, wrap(async (req, res) => {
  const pg = paginate(req), q = str(req.query.q), f = { ...(str(req.query.role) && { role: str(req.query.role) }), ...(str(req.query.status) && { status: str(req.query.status) }),
    ...(q && { $or: [{ name: new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }, { phone: normalizePhone(q) || '-' }] }) };
  const [items, total] = await list(User, f, pg, '-createdAt'); res.json(pageResult(items, total, pg));
}));
router.patch('/users/:id', superOnly, wrap(async (req, res) => {
  const b = z.object({ role: z.enum(ROLES).optional(), status: z.enum(['active', 'suspended']).optional() }).parse(req.body);
  if (req.params.id === req.user.id) throw httpError(409, 'You cannot change your own role or status');
  const u = await User.findById(req.params.id); if (!u) throw httpError(404, 'Not found');
  if (b.role && b.role !== u.role) {
    if (b.role === 'vendor' || u.role === 'vendor') throw httpError(409, 'Vendor role changes go through applications and shop suspension');
    u.role = b.role;
  }
  if (b.status) { u.status = b.status; if (b.status === 'suspended') { u.refreshTokens = []; await Shop.updateOne({ vendor: u.id }, { status: 'suspended' }); } }
  await u.save(); audit(req.user.id, 'user.update', 'User', u.id, b, req.ip); res.json(u);
}));
router.get('/audit', superOnly, wrap(async (req, res) => {
  const pg = paginate(req, 100), f = { ...(str(req.query.action) && { action: str(req.query.action) }), ...(str(req.query.actor) && { actor: str(req.query.actor) }) };
  const [items, total] = await list(AuditLog, f, pg, '-createdAt', [['actor', 'name role']]); res.json(pageResult(items, total, pg));
}));

// ---- dashboard stats ----
router.get('/stats', anyAdmin, wrap(async (_q, res) => {
  const [pendingApplications, activeVendors, pendingProducts, paidOrders, gmv, byStatus] = await Promise.all([
    VendorApplication.countDocuments({ status: 'pending' }), Shop.countDocuments({ status: 'active' }), Product.countDocuments({ status: 'pending_review' }),
    Order.countDocuments({ paid: true }), Order.aggregate([{ $match: { paid: true } }, { $group: { _id: null, t: { $sum: '$total' } } }]),
    SubOrder.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }])]);
  res.json({ pendingApplications, activeVendors, pendingProducts, paidOrders, gmvKobo: gmv[0] ? gmv[0].t : 0, subOrdersByStatus: Object.fromEntries(byStatus.map((r) => [r._id, r.n])) });
}));
// ---- vendor performance flags (any admin) ----
router.get('/vendor-performance', anyAdmin, wrap(async (req, res) => {
  const since = new Date(Date.now() - perf.DEFAULTS.windowDays * 86400000), rows = await SubOrder.aggregate(perf.pipeline(since));
  const shops = await Shop.find({ _id: { $in: rows.map((r) => r._id) } }).select('name slug status rating');
  const byId = new Map(shops.map((s) => [String(s._id), s]));
  let items = rows.filter((r) => byId.has(String(r._id))).map((r) => { const s = byId.get(String(r._id)); return { shop: { id: s.id, name: s.name, slug: s.slug, status: s.status }, ...perf.evaluate(r, s.rating) }; });
  if (req.query.flagged === 'true') items = items.filter((i) => i.flags.length);
  items.sort((a, b) => b.flags.length - a.flags.length || b.problemRate - a.problemRate);
  res.json({ windowDays: perf.DEFAULTS.windowDays, items }); // act on flags with PATCH /admin/shops/:id/status (suspend) - nothing is suspended automatically
}));
// ---- coupons (operations) ----
const Coupon = require('../models/Coupon'), CouponRedemption = require('../models/CouponRedemption');
const oid = z.string().regex(/^[a-f0-9]{24}$/i), money = z.number().int().min(1);
const couponBody = z.object({ code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,20}$/), type: z.enum(['percent', 'fixed']), value: money, maxDiscount: money.optional(), minOrder: z.number().int().min(0).optional(),
  shop: oid.optional(), category: oid.optional(), startsAt: z.coerce.date().optional(), expiresAt: z.coerce.date().optional(), usageLimit: z.number().int().min(1).optional(), perBuyerLimit: z.number().int().min(1).max(50).optional() })
  .refine((c) => c.type !== 'percent' || (c.value <= 100), { message: 'Percent must be 1-100', path: ['value'] }).refine((c) => c.type === 'percent' || !c.maxDiscount, { message: 'maxDiscount is only for percent coupons', path: ['maxDiscount'] })
  .refine((c) => !c.startsAt || !c.expiresAt || c.startsAt < c.expiresAt, { message: 'expiresAt must be after startsAt', path: ['expiresAt'] });
router.get('/coupons', operations, wrap(async (req, res) => { const pg = paginate(req); const [items, total] = await list(Coupon, {}, pg, '-createdAt'); res.json(pageResult(items, total, pg)); }));
router.post('/coupons', operations, wrap(async (req, res) => { const c = await Coupon.create({ ...couponBody.parse(req.body), createdBy: req.user.id }); audit(req.user.id, 'coupon.create', 'Coupon', c.id, { code: c.code }, req.ip); res.status(201).json(c); }));
router.patch('/coupons/:id', operations, wrap(async (req, res) => { // the discount itself (code/type/value/scope) is fixed once created; create a new coupon instead
  const b = z.object({ active: z.boolean(), expiresAt: z.coerce.date().nullable(), usageLimit: z.number().int().min(1).nullable(), perBuyerLimit: z.number().int().min(1).max(50) }).partial().parse(req.body);
  const c = await Coupon.findByIdAndUpdate(req.params.id, b, { new: true }); if (!c) throw httpError(404, 'Not found'); audit(req.user.id, 'coupon.update', 'Coupon', c.id, b, req.ip); res.json(c);
}));
router.get('/coupons/:id/redemptions', operations, wrap(async (req, res) => { const pg = paginate(req); const [items, total] = await list(CouponRedemption, { coupon: req.params.id }, pg, '-createdAt', [['buyer', 'name']]); res.json(pageResult(items, total, pg)); }));
// ---- returns and disputes (moderator) ----
router.get('/disputes', moderation, wrap(async (req, res) => {
  const pg = paginate(req), f = { status: str(req.query.status) || 'open' };
  const [items, total] = await list(Dispute, f, pg, '-createdAt', [['buyer', 'name'], ['shop', 'name']]); res.json(pageResult(items, total, pg));
}));
router.get('/disputes/:id', moderation, wrap(async (req, res) => {
  const d = await Dispute.findById(req.params.id).populate('buyer', 'name').populate('shop', 'name'); if (!d) throw httpError(404, 'Not found');
  res.json({ dispute: d, subOrder: await SubOrder.findById(d.subOrder).populate('order', 'orderNumber') });
}));
router.post('/disputes/:id/resolve', moderation, wrap(async (req, res) => {
  const b = z.object({ outcome: z.enum(['refund', 'reject']), note: z.string().trim().min(3).max(500) }).parse(req.body);
  const d = await Dispute.findOne({ _id: req.params.id, status: 'open' }); if (!d) throw httpError(404, 'Open dispute not found');
  let so = await SubOrder.findById(d.subOrder); const path = resolutionPath(so.status, b.outcome); // throws 409 if the sub-order is not in a resolvable state
  for (const to of path) so = await transition(so, to, { by: req.user.id, note: b.note });
  const done = await Dispute.findOneAndUpdate({ _id: d._id, status: 'open' }, { status: 'resolved', outcome: b.outcome, resolutionNote: b.note, resolvedBy: req.user.id, resolvedAt: new Date(),
    ...(b.outcome === 'refund' && { refund: { status: 'pending_manual', amount: so.subtotal + so.deliveryFee - (so.discount || 0) } }) }, { new: true }); // money moves in Phase 3 (Paystack refunds); until then operations refunds manually
  const order = await Order.findById(d.order).select('orderNumber');
  notify(d.buyer, 'dispute_resolved', { type: d.type, outcome: b.outcome, note: b.note, orderNumber: order && order.orderNumber });
  audit(req.user.id, `dispute.${b.outcome}`, 'Dispute', d.id, { note: b.note, subOrder: String(d.subOrder) }, req.ip); res.json(done);
}));
module.exports = router;
