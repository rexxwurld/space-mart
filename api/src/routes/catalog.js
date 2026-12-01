// Public storefront API: only active products from active shops are ever returned.
const router = require('express').Router();
const Product = require('../models/Product'), Shop = require('../models/Shop'), Category = require('../models/Category');
const Review = require('../models/Review'); const { wrap, paginate, pageResult, str } = require('../utils/helpers'); const { maskName } = require('../services/ratings');
router.get('/categories', wrap(async (_q, res) => res.json(await Category.find().select('name slug parent').sort('name'))));
router.get('/products', wrap(async (req, res) => {
  const q = str(req.query.q), category = str(req.query.category), shop = str(req.query.shop), pg = paginate(req);
  const shopIds = await Shop.find({ status: 'active', ...(shop ? { slug: shop } : {}) }).distinct('_id');
  const f = { status: 'active', shop: { $in: shopIds } };
  if (category) { const c = await Category.findOne({ slug: category }); f.category = c ? { $in: [c._id, ...(await Category.find({ parent: c._id }).distinct('_id'))] } : null; }
  if (q) f.$text = { $search: q };
  const min = Number(req.query.min), max = Number(req.query.max);
  if (min >= 0 || max >= 0) f.price = { ...(min >= 0 && { $gte: min }), ...(max >= 0 && { $lte: max }) };
  const minRating = Number(req.query.minRating); if (minRating >= 1 && minRating <= 5) f['rating.avg'] = { $gte: minRating }; // products with no reviews have avg 0, so they drop out of a rating filter
  const order = { rating: { 'rating.avg': -1, 'rating.count': -1 }, price_asc: { price: 1 }, price_desc: { price: -1 } }[str(req.query.sort)] || { createdAt: -1 };
  const [items, total] = await Promise.all([Product.find(f).sort(order).skip(pg.skip).limit(pg.limit).populate('shop', 'name slug').select('-variants -rejectionReason'), Product.countDocuments(f)]);
  res.json(pageResult(items, total, pg));
}));
router.get('/products/:slug', wrap(async (req, res) => {
  const p = await Product.findOne({ slug: req.params.slug, status: 'active' }).populate('shop', 'name slug status policies').populate('category', 'name slug').select('-rejectionReason');
  if (!p || p.shop.status !== 'active') return res.status(404).json({ error: 'Not found' });
  res.json(p);
}));
router.get('/products/:slug/reviews', wrap(async (req, res) => {
  const p = await Product.findOne({ slug: req.params.slug, status: 'active' }).select('rating'); if (!p) return res.status(404).json({ error: 'Not found' });
  const pg = paginate(req), f = { product: p._id };
  const [rows, total] = await Promise.all([Review.find(f).sort('-createdAt').skip(pg.skip).limit(pg.limit).populate('buyer', 'name'), Review.countDocuments(f)]);
  res.json({ rating: p.rating, ...pageResult(rows.map((r) => ({ id: r.id, rating: r.rating, comment: r.comment, verifiedPurchase: r.verifiedPurchase, by: maskName(r.buyer && r.buyer.name), createdAt: r.createdAt })), total, pg) });
}));
router.get('/shops/:slug', wrap(async (req, res) => {
  const s = await Shop.findOne({ slug: req.params.slug, status: 'active' }).select('name slug description logo banner location policies rating');
  if (!s) return res.status(404).json({ error: 'Not found' }); res.json(s);
}));
module.exports = router;
