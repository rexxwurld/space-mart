// Edits to sensitive fields of a live product send it back to review; stock-only edits do not.
const SENSITIVE = ['title', 'description', 'images', 'price', 'compareAtPrice', 'category'];
const norm = (v) => JSON.stringify(Array.isArray(v) ? v : v == null ? null : String(v));
const vprices = (vs) => JSON.stringify((vs || []).map((v) => [String(v.label), v.price ?? null]));
function needsReview(current, patch) {
  if (current.status === 'rejected') return true;
  if (!['active', 'out_of_stock'].includes(current.status)) return false;
  if (SENSITIVE.some((k) => k in patch && norm(patch[k]) !== norm(current[k]))) return true;
  return 'variants' in patch && vprices(patch.variants) !== vprices(current.variants);
}
module.exports = { needsReview, SENSITIVE };
