// Buyer: check a code against the current cart before paying. Nothing is used up here.
const router = require('express').Router(), { z } = require('zod');
const Cart = require('../models/Cart'); const { authenticate } = require('../middleware/auth'); const { wrap } = require('../utils/helpers'); const { httpError } = require('../utils/errors');
const { buildOrderPlan } = require('../services/pricing'); const settings = require('../services/settings'); const coupons = require('../services/coupons');
router.use(authenticate);
router.post('/validate', wrap(async (req, res) => {
  const b = z.object({ code: z.string().min(3).max(30), state: z.string().optional(), area: z.string().optional() }).parse(req.body);
  const cart = await Cart.findOne({ user: req.user.id }).populate({ path: 'items.product', populate: [{ path: 'category' }, { path: 'shop' }] });
  if (!cart || !cart.items.length) throw httpError(400, 'Cart is empty');
  const { fee } = await settings.deliveryFor({ state: b.state, area: b.area }), plan = buildOrderPlan(cart.items, { globalRate: await settings.globalCommission(), feePerShop: fee });
  const r = await coupons.evaluate(b.code, req.user.id, cart.items, plan);
  res.json({ code: r.coupon.code, discount: r.discount, itemsTotal: plan.itemsTotal, deliveryFee: plan.deliveryFee, total: plan.total - r.discount });
}));
module.exports = router;
