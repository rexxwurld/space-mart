const router = require('express').Router(), { z } = require('zod');
const Shop = require('../models/Shop'), Product = require('../models/Product'), Category = require('../models/Category'); const { SubOrder } = require('../models/Order');
const { authenticate, guards } = require('../middleware/auth'); const { wrap, slugify, rand, paginate, pageResult, str, audit } = require('../utils/helpers'); const { httpError } = require('../utils/errors');
const { VENDOR_ALLOWED } = require('../utils/orderStatus'); const { needsReview } = require('../services/moderation'); const { transition } = require('../services/subOrders');
const Payout = require('../models/Payout'); const perf = require('../services/performance'); const { validAccount } = require('../services/payouts');
const { bucketEarnings } = require('../services/earnings'); const { isOurUrl } = require('../services/cloudinary');
router.use(authenticate, guards.vendor);
const myShop = async (req, _res, next) => { try { req.shop = await Shop.findOne({ vendor: req.user.id }); if (!req.shop) throw httpError(404, 'No shop'); if (req.shop.status !== 'active') throw httpError(403, 'Shop suspended'); next(); } catch (e) { next(e); } };
router.use(myShop);
const url = z.string().url().refine(isOurUrl, 'Upload files through Space Mart');

router.get('/shop', (req, res) => res.json(req.shop));
router.put('/shop', wrap(async (req, res) => {
  const b = z.object({ description: z.string().max(1000), logo: url, banner: url, location: z.string(), campusTag: z.string().max(60),
    policies: z.object({ returns: z.string().max(500), delivery: z.string().max(500) }).partial() }).partial().parse(req.body);
  Object.assign(req.shop, b); res.json(await req.shop.save());
}));

const variant = z.object({ id: z.string().optional(), label: z.string().min(1).max(60), sku: z.string().max(40).optional(), price: z.number().int().positive().optional(), stock: z.number().int().min(0) });
const pBody = z.object({ title: z.string().min(2).max(120), category: z.string(), description: z.string().max(3000).optional(), images: z.array(url).max(8),
  price: z.number().int().positive(), compareAtPrice: z.number().int().positive().optional(), stock: z.number().int().min(0).default(0), sku: z.string().max(40).optional(), variants: z.array(variant).max(30).default([]) });
const withIds = (b) => (b.variants ? { ...b, variants: b.variants.map(({ id, ...v }) => (id ? { _id: id, ...v } : v)) } : b);
const checkCategory = async (id) => { if (!(await Category.exists({ _id: id }))) throw httpError(400, 'Unknown category'); };
const checkCompare = (price, compare) => { if (compare != null && compare <= price) throw httpError(400, 'Compare-at price must be higher than the price'); };

router.post('/products', wrap(async (req, res) => {
  const b = pBody.parse(req.body); await checkCategory(b.category); checkCompare(b.price, b.compareAtPrice);
  res.status(201).json(await Product.create({ ...withIds(b), slug: `${slugify(b.title)}-${rand(5)}`, shop: req.shop.id, status: 'pending_review' }));
}));
router.get('/products', wrap(async (req, res) => {
  const pg = paginate(req), f = { shop: req.shop.id, ...(str(req.query.status) && { status: str(req.query.status) }) };
  const [items, total] = await Promise.all([Product.find(f).sort('-createdAt').skip(pg.skip).limit(pg.limit), Product.countDocuments(f)]);
  res.json(pageResult(items, total, pg));
}));
// Sensitive edits (title, description, images, price, category, variant prices) send a live product back to review; other edits do not.
router.put('/products/:id', wrap(async (req, res) => {
  const p = await Product.findOne({ _id: req.params.id, shop: req.shop.id }); if (!p) throw httpError(404, 'Not found');
  const patch = withIds(pBody.partial().parse(req.body));
  if (patch.category) await checkCategory(patch.category);
  checkCompare(patch.price ?? p.price, patch.compareAtPrice ?? p.compareAtPrice);
  const review = needsReview(p, patch); Object.assign(p, patch); if (review) p.status = 'pending_review';
  res.json(await p.save());
}));
// Stock-only update: atomic, never triggers moderation. Body: { stock?, variants?: [{ id, stock }] }
router.patch('/products/:id/stock', wrap(async (req, res) => {
  const b = z.object({ stock: z.number().int().min(0).optional(), variants: z.array(z.object({ id: z.string(), stock: z.number().int().min(0) })).optional() }).parse(req.body);
  const own = { _id: req.params.id, shop: req.shop.id };
  if (!(await Product.exists(own))) throw httpError(404, 'Not found');
  if (b.stock !== undefined) await Product.updateOne(own, { $set: { stock: b.stock } });
  for (const v of b.variants || []) await Product.updateOne(own, { $set: { 'variants.$[v].stock': v.stock } }, { arrayFilters: [{ 'v._id': v.id }] });
  const p = await Product.findOne(own), total = p.variants.length ? p.variants.reduce((n, v) => n + v.stock, 0) : p.stock;
  if (p.status === 'active' && total === 0) p.status = 'out_of_stock'; else if (p.status === 'out_of_stock' && total > 0) p.status = 'active';
  res.json(await p.save());
}));

// Vendors never see buyer contact details or addresses; delivery is coordinated by the platform.
const soView = (q) => q.populate('order', 'orderNumber createdAt').select('-delivery');
router.get('/suborders', wrap(async (req, res) => {
  const pg = paginate(req), f = { shop: req.shop.id, status: { $ne: 'pending_payment' }, ...(str(req.query.status) && { status: str(req.query.status) }) };
  const [items, total] = await Promise.all([soView(SubOrder.find(f).sort('-createdAt').skip(pg.skip).limit(pg.limit)), SubOrder.countDocuments(f)]);
  res.json(pageResult(items, total, pg));
}));
router.get('/suborders/:id', wrap(async (req, res) => { const so = await soView(SubOrder.findOne({ _id: req.params.id, shop: req.shop.id })); if (!so) throw httpError(404, 'Not found'); res.json(so); }));
router.patch('/suborders/:id/status', wrap(async (req, res) => {
  const { status, note } = z.object({ status: z.enum(VENDOR_ALLOWED), note: z.string().max(300).optional() }).parse(req.body);
  if (status === 'vendor_declined' && !note) throw httpError(400, 'Please give a reason for declining');
  const so = await SubOrder.findOne({ _id: req.params.id, shop: req.shop.id }); if (!so) throw httpError(404, 'Not found');
  res.json(await transition(so, status, { by: req.user.id, note }));
}));
// gross / commission / net. "available" = completed orders (payout-eligible); "pending" = paid but not yet completed.
router.get('/earnings', wrap(async (req, res) => {
  const grp = { _id: '$status', subtotal: { $sum: '$subtotal' }, commission: { $sum: '$commissionAmount' }, earnings: { $sum: '$vendorEarnings' }, count: { $sum: 1 } };
  // "available" = completed and not yet in a payout run; completed ones already in a payout are "inPayout" (queued or sent).
  const [rows, claimed] = await Promise.all([
    SubOrder.aggregate([{ $match: { shop: req.shop._id, $or: [{ status: { $ne: 'completed' } }, { payout: null }] } }, { $group: grp }]),
    SubOrder.aggregate([{ $match: { shop: req.shop._id, status: 'completed', payout: { $ne: null } } }, { $group: { _id: null, net: { $sum: '$vendorEarnings' }, count: { $sum: 1 } } }])]);
  const paid = await Payout.aggregate([{ $match: { shop: req.shop._id, status: 'paid' } }, { $group: { _id: null, net: { $sum: '$net' } } }]);
  res.json({ ...bucketEarnings(rows), inPayout: { net: claimed[0] ? claimed[0].net : 0, count: claimed[0] ? claimed[0].count : 0 }, paidOutNet: paid[0] ? paid[0].net : 0 });
}));
router.get('/payouts', wrap(async (req, res) => {
  const pg = paginate(req), f = { shop: req.shop._id };
  const [items, total] = await Promise.all([Payout.find(f).sort('-createdAt').skip(pg.skip).limit(pg.limit).select('-account -processedBy -createdBy'), Payout.countDocuments(f)]); res.json(pageResult(items, total, pg));
}));
router.put('/payout-account', wrap(async (req, res) => {
  const b = z.object({ bankName: z.string().trim().min(2).max(60), accountName: z.string().trim().min(2).max(100), accountNumber: z.string().regex(/^\d{10}$/, 'Account number must be 10 digits') }).parse(req.body);
  if (!validAccount(b)) throw httpError(400, 'Invalid account details');
  req.shop.payoutAccount = b; await req.shop.save(); audit(req.user.id, 'shop.payout_account', 'Shop', req.shop.id, {}, req.ip); // account number is not written to the log
  res.json({ bankName: b.bankName, accountName: b.accountName, accountNumber: '******' + b.accountNumber.slice(-4) });
}));
// The vendor sees the same numbers and flags the admins see.
router.get('/performance', wrap(async (req, res) => {
  const [row] = await SubOrder.aggregate([...perf.pipeline(new Date(Date.now() - perf.DEFAULTS.windowDays * 86400000)), { $match: { _id: req.shop._id } }]);
  res.json({ windowDays: perf.DEFAULTS.windowDays, ...perf.evaluate(row || { orders: 0, declined: 0, problems: 0 }, req.shop.rating) });
}));
module.exports = router;
