// Stock reservation. lines: [{ product, variantId, qty, title }]. Reservation is atomic per line and fully undone on failure.
const Product = require('../models/Product'); const { httpError } = require('../utils/errors');
const filterFor = (l, needStock) => l.variantId
  ? { _id: l.product, variants: { $elemMatch: { _id: l.variantId, ...(needStock ? { stock: { $gte: l.qty } } : {}) } } }
  : { _id: l.product, ...(needStock ? { stock: { $gte: l.qty } } : {}) };
const incFor = (l, sign) => ({ $inc: l.variantId ? { 'variants.$.stock': sign * l.qty } : { stock: sign * l.qty } });
async function release(lines) {
  if (!lines.length) return;
  await Product.bulkWrite(lines.map((l) => ({ updateOne: { filter: filterFor(l, false), update: incFor(l, 1) } })));
}
async function reserve(lines) {
  const done = [];
  try {
    for (const l of lines) {
      const r = await Product.updateOne(filterFor(l, true), incFor(l, -1));
      if (!r.modifiedCount) throw httpError(409, `"${l.title}" just sold out`);
      done.push(l);
    }
  } catch (e) { await release(done); throw e; }
  return done;
}
module.exports = { reserve, release };
