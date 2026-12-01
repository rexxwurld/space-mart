const { Schema, model } = require('mongoose');
const s = new Schema({
  coupon: { type: Schema.Types.ObjectId, ref: 'Coupon', required: true }, buyer: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  order: { type: Schema.Types.ObjectId, ref: 'Order', required: true }, amount: { type: Number, required: true }, // kobo discount given
}, { timestamps: true });
s.index({ order: 1 }, { unique: true }); s.index({ coupon: 1, buyer: 1 });
module.exports = model('CouponRedemption', s);
