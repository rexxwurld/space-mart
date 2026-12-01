const { Schema, model } = require('mongoose');
const { STATUSES } = require('../utils/orderStatus');
const Order = model('Order', new Schema({
  buyer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  orderNumber: { type: String, unique: true },
  address: { street: String, area: String, lga: String, state: String, landmark: String, phone: String },
  deliveryZone: String,
  itemsTotal: Number, deliveryFee: Number, discount: { type: Number, default: 0 }, couponCode: String, total: Number, // kobo
  status: { type: String, enum: ['pending_payment', 'paid', 'cancelled'], default: 'pending_payment', index: true },
  paymentRef: { type: String, index: true }, paid: { type: Boolean, default: false }, paidAt: Date,
  paymentExpiresAt: { type: Date, index: true },
}, { timestamps: true }));
const SubOrder = model('SubOrder', new Schema({
  order: { type: Schema.Types.ObjectId, ref: 'Order', required: true, index: true },
  shop: { type: Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
  items: [{ _id: false, product: { type: Schema.Types.ObjectId, ref: 'Product' }, variantId: Schema.Types.ObjectId, variantLabel: String, title: String, unitPrice: Number, qty: Number }],
  subtotal: Number, deliveryFee: Number, discount: { type: Number, default: 0 }, // discount = this sub-order's share of the order coupon (platform-funded; vendor earnings unchanged)
   commissionAmount: Number, vendorEarnings: Number, // kobo
  status: { type: String, enum: STATUSES, default: 'pending_payment', index: true },
  history: [{ _id: false, status: String, by: { type: Schema.Types.ObjectId, ref: 'User' }, note: String, at: { type: Date, default: Date.now } }],
  trackingNotes: [{ _id: false, note: String, by: { type: Schema.Types.ObjectId, ref: 'User' }, at: { type: Date, default: Date.now } }],
  delivery: { rider: { type: Schema.Types.ObjectId, ref: 'Rider' }, assignedAt: Date, assignedBy: { type: Schema.Types.ObjectId, ref: 'User' }, pickupNote: String, dropoffNote: String }, // ops only; never sent to buyers or vendors
  deliveredAt: Date, autoConfirmAt: { type: Date, default: null },
  payout: { type: Schema.Types.ObjectId, ref: 'Payout', default: null }, // set in Phase 3
}, { timestamps: true }));
SubOrder.schema.index({ status: 1, autoConfirmAt: 1 });
module.exports = { Order, SubOrder };
