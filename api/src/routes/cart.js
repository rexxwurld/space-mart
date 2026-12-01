const router = require('express').Router(), { z } = require('zod');
const Cart = require('../models/Cart'), Product = require('../models/Product');
const { authenticate } = require('../middleware/auth'); const { wrap } = require('../utils/helpers'); const { resolveLine } = require('../services/pricing'); const { httpError } = require('../utils/errors');
router.use(authenticate);
// Prices and availability are recomputed from the DB on every read; the client never sends a price.
const view = async (userId) => {
  const cart = await Cart.findOne({ user: userId }).populate({ path: 'items.product', select: 'title slug price images stock variants status shop', populate: { path: 'shop', select: 'name slug status' } });
  const items = (cart ? cart.items : []).filter((i) => i.product).map((i) => {
    const p = i.product; let r;
    try { r = resolveLine(p, i.variantId, i.qty); } catch { r = { unitPrice: p.price, stock: 0, variantLabel: null, available: false }; }
    return { productId: p.id, variantId: i.variantId || null, title: p.title, slug: p.slug, image: p.images[0] || null, shop: p.shop && { name: p.shop.name, slug: p.shop.slug },
      variantLabel: r.variantLabel, qty: i.qty, unitPrice: r.unitPrice, lineTotal: r.unitPrice * i.qty, available: r.available && p.status === 'active' && p.shop?.status === 'active' };
  });
  return { items, total: items.filter((i) => i.available).reduce((s, i) => s + i.lineTotal, 0) }; // unavailable lines are not charged
};
router.get('/', wrap(async (req, res) => res.json(await view(req.user.id))));
router.put('/items', wrap(async (req, res) => {
  const b = z.object({ productId: z.string(), variantId: z.string().optional(), qty: z.number().int().min(0).max(50) }).parse(req.body);
  const p = await Product.findOne({ _id: b.productId, status: 'active' });
  if (!p) throw httpError(404, 'Product unavailable');
  if (b.qty > 0) resolveLine(p, b.variantId, b.qty); // validates the option (and quantity shape)
  const cart = (await Cart.findOne({ user: req.user.id })) || new Cart({ user: req.user.id, items: [] });
  const i = cart.items.findIndex((x) => String(x.product) === b.productId && String(x.variantId || '') === String(b.variantId || ''));
  if (b.qty === 0) { if (i >= 0) cart.items.splice(i, 1); } else if (i >= 0) cart.items[i].qty = b.qty; else cart.items.push({ product: b.productId, variantId: b.variantId, qty: b.qty });
  await cart.save(); res.json(await view(req.user.id));
}));
router.delete('/', wrap(async (req, res) => { await Cart.deleteOne({ user: req.user.id }); res.json({ items: [], total: 0 }); }));
module.exports = router;
