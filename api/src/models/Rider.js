const { Schema, model } = require('mongoose');
module.exports = model('Rider', new Schema({
  name: { type: String, required: true, trim: true }, phone: { type: String, required: true }, // 234XXXXXXXXXX
  area: String, notes: String, active: { type: Boolean, default: true, index: true },
}, { timestamps: true }));
