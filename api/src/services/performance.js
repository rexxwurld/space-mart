// Vendor performance: decline rate, dispute/return rate and rating over a rolling window, turned into flags for admins.
// Rates are over sub-orders that were ever paid, read from the status history so later changes (e.g. declined -> refunded) do not hide them.
const DEFAULTS = { windowDays: 90, minOrders: 10, maxDeclineRate: 0.2, maxProblemRate: 0.15, minRating: 3.5, minReviews: 5 };
const has = (...s) => ({ $gt: [{ $size: { $setIntersection: ['$history.status', s] } }, 0] });
// One row per shop: { _id: shopId, orders, declined, problems } for sub-orders created since `since`.
const pipeline = (since) => [
  { $match: { createdAt: { $gte: since } } }, { $match: { $expr: has('paid') } },
  { $group: { _id: '$shop', orders: { $sum: 1 }, declined: { $sum: { $cond: [has('vendor_declined'), 1, 0] } }, problems: { $sum: { $cond: [has('disputed', 'return_requested', 'returned'), 1, 0] } } } },
];
const rate = (n, d) => (d ? Math.round((n / d) * 1000) / 1000 : 0);
// m: { orders, declined, problems }, rating: { avg, count }. Small samples are never flagged: a single bad order is not a pattern.
function evaluate(m, rating = { avg: 0, count: 0 }, t = DEFAULTS) {
  const declineRate = rate(m.declined, m.orders), problemRate = rate(m.problems, m.orders), flags = [];
  if (m.orders >= t.minOrders) {
    if (declineRate > t.maxDeclineRate) flags.push('high_decline_rate');
    if (problemRate > t.maxProblemRate) flags.push('high_dispute_rate');
  }
  if (rating.count >= t.minReviews && rating.avg < t.minRating) flags.push('low_rating');
  return { orders: m.orders, declineRate, problemRate, rating, flags };
}
module.exports = { DEFAULTS, pipeline, evaluate, rate };
