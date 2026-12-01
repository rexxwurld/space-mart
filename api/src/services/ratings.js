// Pure review rules (no DB) so they can be unit tested.
const REVIEWABLE = ['delivered', 'completed']; // reviews only after delivery
const canReview = (subOrderStatus) => REVIEWABLE.includes(subOrderStatus);
const validRating = (r) => Number.isInteger(r) && r >= 1 && r <= 5;
const round1 = (n) => Math.round(n * 10) / 10;
const summarize = (ratings) => {
  if (!ratings.length) return { avg: 0, count: 0 };
  return { avg: round1(ratings.reduce((s, r) => s + r, 0) / ratings.length), count: ratings.length };
};
// Public reviews show "Ada O." not the full name.
const maskName = (name) => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Customer';
  return parts.length === 1 ? parts[0] : `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
};
module.exports = { REVIEWABLE, canReview, validRating, round1, summarize, maskName };
