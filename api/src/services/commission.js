// Pure money math (kobo integers). Vendor earnings = item subtotal - commission; delivery fees belong to the platform's logistics.
function checkRate(r) { if (typeof r !== 'number' || !(r >= 0 && r <= 1)) throw new Error('Invalid commission rate'); return r; }
const rateFor = (categoryRate, globalRate) => checkRate(categoryRate ?? globalRate);
const commissionOn = (lineKobo, rate) => Math.round(lineKobo * checkRate(rate));
// lines: [{ lineTotal, categoryRate }]
function splitLines(lines, globalRate) {
  let subtotal = 0, commission = 0;
  for (const l of lines) { subtotal += l.lineTotal; commission += commissionOn(l.lineTotal, rateFor(l.categoryRate, globalRate)); }
  return { subtotal, commission, vendorEarnings: subtotal - commission };
}
// subOrders: [{ subtotal, commissionAmount, vendorEarnings }] -> payout totals
const sumPayout = (subs) => subs.reduce((t, s) => ({ gross: t.gross + s.subtotal, commission: t.commission + s.commissionAmount, net: t.net + s.vendorEarnings }), { gross: 0, commission: 0, net: 0 });
module.exports = { rateFor, commissionOn, splitLines, sumPayout };
