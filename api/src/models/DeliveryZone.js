const { Schema, model } = require('mongoose');
module.exports = model('DeliveryZone', new Schema({
  name: { type: String, required: true, unique: true },
  states: [String], areas: [String], // area match beats state-only match
  feeKobo: { type: Number, required: true, min: 0, validate: Number.isInteger }, active: { type: Boolean, default: true },
}, { timestamps: true }));
