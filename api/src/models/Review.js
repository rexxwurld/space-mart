const { Schema, model } = require('mongoose');
const s = new Schema({
  buyer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  shop: { type: Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
  subOrder: { type: Schema.Types.ObjectId, ref: 'SubOrder', required: true },
  rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
  comment: { type: String, maxlength: 1000 },
  verifiedPurchase: { type: Boolean, default: true }, // reviews are only accepted for delivered/completed sub-orders
}, { timestamps: true });
s.index({ subOrder: 1, product: 1 }, { unique: true }); // one review per product per purchase
s.index({ product: 1, createdAt: -1 });
module.exports = model('Review', s);
