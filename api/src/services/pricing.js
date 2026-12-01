// Server-side pricing. Prices and stock always come from DB documents, never from the client.
const { httpError } = require('../utils/errors'); const { splitLines } = require('./commission');
function resolveLine(product, variantId, qty) {
  if (!Number.isInteger(qty) || qty < 1) throw httpError(400, 'Invalid quantity');
  const vs = product.variants || [];
  if (vs.length) {
    if (!variantId) throw httpError(400, `Choose an option for "${product.title}"`);
    const v = vs.find((x) => String(x._id) === String(variantId));
    if (!v) throw httpError(400, 'That option is not available');
    const stock = v.stock || 0;
    return { unitPrice: v.price ?? product.price, stock, variantId: v._id, variantLabel: v.label, available: qty <= stock };
  }
  const stock = product.stock || 0;
  return { unitPrice: product.price, stock, variantId: null, variantLabel: null, available: qty <= stock };
}
// items: [{ product (populated with category + shop), variantId, qty }]
function buildOrderPlan(items, { globalRate, feePerShop }) {
  const groups = new Map();
  for (const { product: p, variantId, qty } of items) {
    if (!p || p.status !== 'active' || !p.shop || p.shop.status !== 'active') throw httpError(409, `"${p ? p.title : 'An item'}" is no longer available`);
    const r = resolveLine(p, variantId, qty);
    if (!r.available) throw httpError(409, `Only ${r.stock} left of "${p.title}"`);
    const k = String(p.shop._id), g = groups.get(k) || { shop: p.shop._id, items: [], lines: [] };
    g.items.push({ product: p._id, variantId: r.variantId, variantLabel: r.variantLabel, title: p.title, unitPrice: r.unitPrice, qty });
    g.lines.push({ lineTotal: r.unitPrice * qty, categoryRate: p.category ? p.category.commissionRate : null });
    groups.set(k, g);
  }
  const subs = [...groups.values()].map((g) => { const s = splitLines(g.lines, globalRate); return { shop: g.shop, items: g.items, subtotal: s.subtotal, commissionAmount: s.commission, vendorEarnings: s.vendorEarnings, deliveryFee: feePerShop }; });
  const itemsTotal = subs.reduce((n, s) => n + s.subtotal, 0), deliveryFee = feePerShop * subs.length;
  return { subs, itemsTotal, deliveryFee, total: itemsTotal + deliveryFee };
}
module.exports = { resolveLine, buildOrderPlan };
