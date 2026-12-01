// Pure payout rules (no DB): grouping, status flow and CSV export for bank transfers.
const FLOW = { pending: ['processing', 'paid', 'cancelled'], processing: ['paid', 'cancelled'], paid: [], cancelled: [] };
const canPayoutTransition = (from, to) => (FLOW[from] || []).includes(to);
const validAccount = (a) => !!a && /^\d{10}$/.test(String(a.accountNumber || '')) && !!String(a.bankName || '').trim() && !!String(a.accountName || '').trim();
// subOrders: completed, unclaimed sub-orders [{_id, shop, subtotal, commissionAmount, vendorEarnings}]; shops: Map(shopId -> {vendor, payoutAccount}).
// One payout per shop. Vendors with no valid bank account, or below the minimum, are skipped (and reported), not paid.
function planPayouts(subOrders, shops, { minNet = 0 } = {}) {
  const by = new Map();
  for (const so of subOrders) {
    const k = String(so.shop), g = by.get(k) || { shop: k, subOrders: [], gross: 0, commission: 0, net: 0 };
    g.subOrders.push(String(so._id)); g.gross += so.subtotal; g.commission += so.commissionAmount; g.net += so.vendorEarnings; by.set(k, g);
  }
  const payouts = [], skipped = [];
  for (const g of by.values()) {
    const shop = shops.get(g.shop);
    if (!shop) skipped.push({ shop: g.shop, reason: 'shop_not_found' });
    else if (!validAccount(shop.payoutAccount)) skipped.push({ shop: g.shop, reason: 'no_payout_account' });
    else if (g.net < minNet) skipped.push({ shop: g.shop, reason: 'below_minimum' });
    else payouts.push({ ...g, vendor: String(shop.vendor), account: shop.payoutAccount });
  }
  return { payouts, skipped };
}
// Spreadsheet apps run a cell starting with = + - @ as a formula; prefix it so vendor-controlled text cannot.
const cell = (v) => { let s = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const toCsv = (header, rows) => [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
const naira = (kobo) => (kobo / 100).toFixed(2);
module.exports = { canPayoutTransition, validAccount, planPayouts, toCsv, naira };
