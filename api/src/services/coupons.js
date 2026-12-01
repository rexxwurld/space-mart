const Coupon = require('../models/Coupon'), CouponRedemption = require('../models/CouponRedemption');
const { computeDiscount, couponLines } = require('./couponRules'); const { resolveLine } = require('./pricing'); const { httpError } = require('../utils/errors');
// Looks the code up and works out the discount for this cart. Does not use the code up.
async function evaluate(code, buyer, cartItems, plan) {
  const coupon = await Coupon.findOne({ code: String(code || '').trim().toUpperCase() }); if (!coupon) throw httpError(400, 'This code is not valid');
  const buyerUses = await CouponRedemption.countDocuments({ coupon: coupon._id, buyer });
  const r = computeDiscount(coupon, couponLines(cartItems, resolveLine), { deliveryFee: plan.deliveryFee, buyerUses });
  return { coupon, ...r };
}
// Uses the code up. The usage-limit check is a single atomic update, so concurrent checkouts cannot exceed the limit.
async function redeem(coupon, buyer, orderId, amount) {
  const inc = await Coupon.findOneAndUpdate({ _id: coupon._id, active: true, $or: [{ usageLimit: null }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }] }, { $inc: { usedCount: 1 } }, { new: true });
  if (!inc) throw httpError(409, 'This code has just reached its usage limit');
  try {
    if ((await CouponRedemption.countDocuments({ coupon: coupon._id, buyer })) >= (coupon.perBuyerLimit || 1)) throw httpError(409, 'You have already used this code');
    await CouponRedemption.create({ coupon: coupon._id, buyer, order: orderId, amount });
  } catch (e) { await Coupon.updateOne({ _id: coupon._id }, { $inc: { usedCount: -1 } }); throw e; }
}
// An unpaid order that is cancelled or expires gives its code back. Safe to call twice.
async function release(orderId) {
  const r = await CouponRedemption.findOneAndDelete({ order: orderId }); if (r) await Coupon.updateOne({ _id: r.coupon, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } });
}
module.exports = { evaluate, redeem, release };
