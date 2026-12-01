const { Schema, model } = require('mongoose');
module.exports = model('Address', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  label: { type: String, default: 'Home' }, street: { type: String, required: true }, area: { type: String, required: true },
  lga: String, state: { type: String, required: true }, landmark: String, phone: { type: String, required: true }, // phone stored as 234XXXXXXXXXX
  isDefault: { type: Boolean, default: false },
}, { timestamps: true }));
