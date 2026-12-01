// Buyer reviews. Only for a product bought in one of the buyer's own sub-orders that has been delivered/completed.
const router = require('express').Router(), { z } = require('zod');
const Review = require('../models/Review'), Product = require('../models/Product'), Shop = require('../models/Shop'); const { SubOrder } = require('../models/Order');
const { authenticate } = require('../middleware/auth'); const { wrap, paginate, pageResult } = require('../utils/helpers'); const { httpError } = require('../utils/errors');
const { canReview } = require('../services/ratings'); const { refreshRatings } = require('../services/reviews'); const { notify } = require('../services/notify');
router.use(authenticate);
const rating = z.number().int().min(1).max(5), comment = z.string().trim().max(1000).optional();
router.post('/', wrap(async (req, res) => {
  const b = z.object({ subOrderId: z.string(), productId: z.string(), rating, comment }).parse(req.body);
  const so = await SubOrder.findById(b.subOrderId).populate('order', 'buyer'); if (!so || String(so.order.buyer) !== req.user.id) throw httpError(404, 'Not found');
  if (!canReview(so.status)) throw httpError(409, 'You can review an item after it has been delivered');
  if (!so.items.some((i) => String(i.product) === b.productId)) throw httpError(400, 'That product is not in this order');
  const r = await Review.create({ buyer: req.user.id, product: b.productId, shop: so.shop, subOrder: so._id, rating: b.rating, comment: b.comment }); // duplicate -> 409 via the unique index
  await refreshRatings(r.product, r.shop);
  const [shop, p] = await Promise.all([Shop.findById(r.shop).select('vendor'), Product.findById(r.product).select('title')]);
  if (shop) notify(shop.vendor, 'new_review', { rating: r.rating, title: p && p.title });
  res.status(201).json(r);
}));
router.get('/mine', wrap(async (req, res) => {
  const pg = paginate(req), f = { buyer: req.user.id };
  const [items, total] = await Promise.all([Review.find(f).sort('-createdAt').skip(pg.skip).limit(pg.limit).populate('product', 'title slug'), Review.countDocuments(f)]); res.json(pageResult(items, total, pg));
}));
router.put('/:id', wrap(async (req, res) => {
  const b = z.object({ rating, comment }).parse(req.body);
  const r = await Review.findOneAndUpdate({ _id: req.params.id, buyer: req.user.id }, { rating: b.rating, comment: b.comment }, { new: true }); if (!r) throw httpError(404, 'Not found');
  await refreshRatings(r.product, r.shop); res.json(r);
}));
router.delete('/:id', wrap(async (req, res) => {
  const r = await Review.findOneAndDelete({ _id: req.params.id, buyer: req.user.id }); if (!r) throw httpError(404, 'Not found'); await refreshRatings(r.product, r.shop); res.json({ ok: true });
}));
module.exports = router;
