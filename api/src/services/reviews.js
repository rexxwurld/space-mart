// Keeps the rating summary on Product and Shop in step with the Review collection (recomputed, so it cannot drift).
const Review = require('../models/Review'), Product = require('../models/Product'), Shop = require('../models/Shop'); const { round1 } = require('./ratings');
const agg = async (field, id) => {
  const [r] = await Review.aggregate([{ $match: { [field]: id } }, { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } }]);
  return r ? { avg: round1(r.avg), count: r.count } : { avg: 0, count: 0 };
};
async function refreshRatings(productId, shopId) {
  await Promise.all([
    agg('product', productId).then((rating) => Product.updateOne({ _id: productId }, { $set: { rating } })),
    agg('shop', shopId).then((rating) => Shop.updateOne({ _id: shopId }, { $set: { rating } })),
  ]);
}
module.exports = { refreshRatings };
