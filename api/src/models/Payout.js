const { Schema, model } = require('mongoose');
const s = new Schema({
  shop: { type: Schema.Types.ObjectId, ref: 'Shop', required: true, index: true },
  vendor: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  subOrders: [{ type: Schema.Types.ObjectId, ref: 'SubOrder' }],
  gross: Number, commission: Number, net: Number, // kobo; net = what the vendor receives
  account: { bankName: String, accountName: String, accountNumber: String }, // snapshot at run time, so later edits cannot redirect a queued payout
  status: { type: String, enum: ['pending', 'processing', 'paid', 'cancelled'], default: 'pending', index: true },
  reference: String, paidAt: Date, note: String,
  createdBy: { type: Schema.Types.ObjectId, ref: 'User' }, processedBy: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
module.exports = model('Payout', s);
