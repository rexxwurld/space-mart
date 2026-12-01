// /sitemap.xml and /robots.txt. Only public things are listed: active shops and active products of active shops.
// Frontend URL shapes assumed: /product/:slug, /shop/:slug, /category/:slug (change PATHS if the storefront differs).
const router = require('express').Router(); const cfg = require('../config');
const Product = require('../models/Product'), Shop = require('../models/Shop'), Category = require('../models/Category');
const { wrap } = require('../utils/helpers'); const { buildSitemap, robots } = require('../services/seo');
const PATHS = { product: '/product/', shop: '/shop/', category: '/category/' }, base = () => cfg.frontendUrl.replace(/\/$/, '');
router.get('/sitemap.xml', wrap(async (req, res) => {
  const shops = await Shop.find({ status: 'active' }).select('slug updatedAt'), shopIds = shops.map((s) => s._id);
  const [products, cats] = await Promise.all([Product.find({ status: 'active', shop: { $in: shopIds } }).sort('-updatedAt').limit(45000).select('slug updatedAt'), Category.find().select('slug updatedAt')]);
  const entries = [{ loc: base() + '/' }, ...cats.map((c) => ({ loc: base() + PATHS.category + c.slug, lastmod: c.updatedAt })), ...shops.map((s) => ({ loc: base() + PATHS.shop + s.slug, lastmod: s.updatedAt })), ...products.map((p) => ({ loc: base() + PATHS.product + p.slug, lastmod: p.updatedAt }))];
  res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(buildSitemap(entries));
}));
router.get('/robots.txt', (req, res) => res.type('text/plain').send(robots(base(), `${req.protocol}://${req.get('host')}`)));
module.exports = router;
