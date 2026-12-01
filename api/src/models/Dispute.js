const { Schema, model } = require('mongoose');
const s = new Schema({
  subOrder: { type: Schema.Types.ObjectId, ref: 'SubOrder', required: true, index: true },
  order: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
  buyer: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  shop: { type: Schema.Types.ObjectId, ref: 'Shop', required: true },
  type: { type: String, enum: ['return', 'dispute'], required: true },
  reason: { type: String, required: true, maxlength: 500 },
  status: { type: String, enum: ['open', 'resolved'], default: 'open', index: true },
  outcome: { type: String, enum: ['refund', 'reject'] }, resolutionNote: String,
  refund: { status: { type: String, enum: ['pending_manual'] }, amount: Number }, // actual Paystack refund arrives in Phase 3
  resolvedBy: { type: Schema.Types.ObjectId, ref: 'User' }, resolvedAt: Date,
}, { timestamps: true });
s.index({ subOrder: 1 }, { unique: true, partialFilterExpression: { status: 'open' }, name: 'one_open_per_suborder' });
module.exports = model('Dispute', s);
