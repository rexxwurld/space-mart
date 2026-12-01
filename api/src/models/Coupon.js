const { Schema, model } = require('mongoose');
const s = new Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  type: { type: String, enum: ['percent', 'fixed'], required: true },
  value: { type: Number, required: true, min: 1 },            // percent: 1-100; fixed: kobo
  maxDiscount: { type: Number, min: 1, default: null },        // kobo cap, for percent coupons
  minOrder: { type: Number, min: 0, default: 0 },              // kobo, on the items total
  shop: { type: Schema.Types.ObjectId, ref: 'Shop', default: null },         // optional scope: only this shop's items
  category: { type: Schema.Types.ObjectId, ref: 'Category', default: null }, // optional scope: this category (and its sub-categories)
  startsAt: Date, expiresAt: Date,
  usageLimit: { type: Number, min: 1, default: null },         // total redemptions, null = unlimited
  perBuyerLimit: { type: Number, min: 1, default: 1 },
  usedCount: { type: Number, default: 0, min: 0 },
  active: { type: Boolean, default: true, index: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
module.exports = model('Coupon', s);
