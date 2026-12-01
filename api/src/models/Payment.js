const { Schema, model } = require('mongoose');
module.exports = model('Payment', new Schema({
  order: { type: Schema.Types.ObjectId, ref: 'Order', required: true },
  reference: { type: String, required: true, unique: true },
  amount: { type: Number, required: true }, // kobo
  status: { type: String, enum: ['initiated', 'success', 'amount_mismatch', 'paid_after_cancel', 'failed'], default: 'initiated' },
  processedEventIds: [String], rawEvents: [Object],
}, { timestamps: true }));
