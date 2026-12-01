const { Schema, model } = require('mongoose');
module.exports = model('Shop', new Schema({
  vendor: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  application: { type: Schema.Types.ObjectId, ref: 'VendorApplication' },
  name: { type: String, required: true }, slug: { type: String, required: true, unique: true },
  description: String, logo: String, banner: String, location: String, campusTag: String,
  categories: [{ type: Schema.Types.ObjectId, ref: 'Category' }],
  payoutAccount: { type: { bankName: String, accountName: String, accountNumber: String }, select: false }, // hidden by default; only payout runs load it with +payoutAccount // where payouts are sent (10-digit NUBAN)
  policies: { returns: String, delivery: String },
  rating: { avg: { type: Number, default: 0 }, count: { type: Number, default: 0 } },
  status: { type: String, enum: ['active', 'suspended'], default: 'active', index: true },
}, { timestamps: true }));
