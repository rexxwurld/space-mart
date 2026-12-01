// Pure coupon rules (no DB). Discounts apply to ITEMS only (never delivery) and are funded by the platform: commission and
// vendor earnings are still computed on the full item price, so a coupon never reduces what a vendor earns.
const { httpError } = require('../utils/errors');
const MIN_CHARGE = 10000; // kobo (N100): the buyer always pays at least this, so the Paystack charge stays valid
const naira = (k) => '₦' + (k / 100).toLocaleString('en-NG');
// items: cart items with product populated (category with its parent, shop). Lines mirror what buildOrderPlan priced.
const couponLines = (items, resolveLine) => items.map(({ product: p, variantId, qty }) => ({
  shopId: String(p.shop._id), categoryId: p.category ? String(p.category._id) : null, parentCategoryId: p.category && p.category.parent ? String(p.category.parent) : null,
  lineTotal: resolveLine(p, variantId, qty).unitPrice * qty,
}));
const inScope = (c, l) => (!c.shop || String(c.shop) === l.shopId) && (!c.category || String(c.category) === l.categoryId || String(c.category) === l.parentCategoryId);
function computeDiscount(c, lines, { deliveryFee = 0, buyerUses = 0, now = new Date() } = {}) {
  if (!c || !c.active) throw httpError(400, 'This code is not valid');
  if (c.startsAt && now < new Date(c.startsAt)) throw httpError(400, 'This code is not active yet');
  if (c.expiresAt && now > new Date(c.expiresAt)) throw httpError(400, 'This code has expired');
  if (c.usageLimit != null && c.usedCount >= c.usageLimit) throw httpError(409, 'This code has reached its usage limit');
  if (buyerUses >= (c.perBuyerLimit || 1)) throw httpError(409, 'You have already used this code');
  const itemsTotal = lines.reduce((n, l) => n + l.lineTotal, 0), eligible = lines.filter((l) => inScope(c, l)).reduce((n, l) => n + l.lineTotal, 0);
  if (!eligible) throw httpError(400, 'This code does not apply to the items in your cart');
  if (itemsTotal < (c.minOrder || 0)) throw httpError(400, `Spend at least ${naira(c.minOrder)} on items to use this code`);
  let d = c.type === 'percent' ? Math.floor((eligible * c.value) / 100) : c.value;
  if (c.type === 'percent' && c.maxDiscount) d = Math.min(d, c.maxDiscount);
  d = Math.min(d, eligible, Math.max(0, itemsTotal + deliveryFee - MIN_CHARGE));
  if (d <= 0) throw httpError(400, 'Your order is too small for this code');
  return { discount: d, eligible, itemsTotal };
}
// Splits a discount across sub-orders in proportion to their item subtotals; shares always add up to the discount exactly.
function allocate(discount, subtotals) {
  const sum = subtotals.reduce((n, s) => n + s, 0); if (!sum || !discount) return subtotals.map(() => 0);
  const shares = subtotals.map((s) => Math.floor((discount * s) / sum)); let rest = discount - shares.reduce((n, s) => n + s, 0);
  const order = subtotals.map((s, i) => i).sort((a, b) => subtotals[b] - subtotals[a]); for (let k = 0; rest > 0; k = (k + 1) % order.length, rest--) shares[order[k]]++;
  return shares;
}
module.exports = { MIN_CHARGE, couponLines, computeDiscount, allocate, inScope };
